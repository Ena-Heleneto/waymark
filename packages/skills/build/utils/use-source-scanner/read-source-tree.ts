import type { ScannerContext } from '#build/utils/use-source-scanner/index'
import { lstatSync, readdirSync } from 'node:fs'
import { join, posix } from 'node:path'

/**
 * 读取指定扫描根的目录树（不跟随任何软链接），按路径顺序拍平并附加来源上下文标签；目录不存在时返回空数组。
 *
 * @param scanRoot - 单个扫描根入口定义。
 * @param scanRoot.area - 所属扫描区域标识。
 * @param scanRoot.collection - 所属集合名称，包级与全局区域为 `null`。
 * @param scanRoot.skill - 所属技能名称，非技能区域为 `null`。
 * @param scanRoot.rootDir - 待读取的目录绝对路径。
 * @returns 附带来源标签的拍平目录条目清单。
 */
export default function readSourceTree({ area, collection, skill, rootDir }: { readonly area: ScannerContext['entries'][number]['area'], readonly collection: string | null, readonly skill: string | null, readonly rootDir: string }) {
  /**
   * 目录树递归采集阶段的节点结构。
   *
   * @property name - 当前节点在父目录中的名称，根节点为空字符串。
   * @property source - 当前节点的绝对路径。
   * @property kind - 节点类型（普通文件、普通目录或软链接）。
   * @property children - 当前目录下的子节点列表。
   */
  interface DirectoryTreeNode { readonly name: string, readonly source: string, readonly kind: 'file' | 'directory' | 'symlink', readonly children: readonly DirectoryTreeNode[] }

  /**
   * 递归读取目标目录树（不跟随任何软链接），目标不存在时返回 `null`。
   *
   * @param targetPath - 待读取的目录或文件绝对路径。
   * @param name - 当前节点在父目录中的名称，根节点为空字符串。
   * @returns 树形目录节点；目标不存在时返回 `null`。
   */
  function readDirectoryTree(targetPath: string, name = ''): DirectoryTreeNode | null {
    const info = lstatSync(targetPath, { throwIfNoEntry: false })
    if (!info)
      return null
    if (info.isSymbolicLink())
      return { name, source: targetPath, kind: 'symlink', children: [] }
    if (info.isFile())
      return { name, source: targetPath, kind: 'file', children: [] }
    if (!info.isDirectory())
      return null

    const childNames = readdirSync(targetPath).sort()
    const children = childNames
      .map(childName => readDirectoryTree(join(targetPath, childName), childName))
      .filter(child => child !== null)
    return { name, source: targetPath, kind: 'directory', children }
  }

  /**
   * 将树形目录节点按深度优先顺序拍平为带上下文标签的平面条目数组。
   *
   * @param node - 待展开的树形目录节点。
   * @param prefix - 父级对应的相对 POSIX 路径前缀。
   * @returns 拍平后的目录条目数组。
   */
  function flattenDirectoryTree(
    node: DirectoryTreeNode,
    prefix = '',
  ): ScannerContext['entries'][number][] {
    const relativePath = node.name ? (prefix ? posix.join(prefix, node.name) : node.name) : ''
    const current = { area, collection, skill, source: node.source, relativePath, kind: node.kind }
    const children = node.children.flatMap(child => flattenDirectoryTree(child, relativePath))
    return [current].concat(children)
  }

  const tree = readDirectoryTree(rootDir)
  return tree ? flattenDirectoryTree(tree) : []
}

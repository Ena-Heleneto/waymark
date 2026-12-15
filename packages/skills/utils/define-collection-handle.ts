import { defu } from 'defu'

/**
 * 技能包支持的 Vite 构建模式，供集合启用条件使用。
 */
export type CollectionMode = 'development' | 'release' | 'production'

/**
 * 声明单个工作流事件的提示词及可选执行参数。
 * 同一技能的不同事件各自维护提示词、启用状态、可选性、优先级和条件。
 */
export interface SkillHookOption {
  prompt: string
  enabled?: boolean
  optional?: boolean
  priority?: number
  condition?: string | null
}

/**
 * 声明技能是否交付，以及按事件组织的 hook 和独立命令名称。
 * 未声明 hook 或 command 的技能仅交付内容，挂载材料由集合子插件消费生成。
 * requiresSkills 使用相关技能在正文中声明的名称，供正式包生成安装映射。
 */
export interface CollectionSkillOption {
  enabled: boolean
  hook?: Record<string, SkillHookOption>
  command?: string
  requiresSkills?: readonly string[]
}

/**
 * 声明集合内容及交付规则。
 *
 * @property packageName - 集合稳定标识，用于文档包路径与安装归档路径。
 * @property mcp - 集合是否启用 MCP 能力。
 * @property docs - 是否纳入集合文档构建，未声明时默认启用（为空或缺失目录时生成占位页）。
 * @property enabled - 直接声明或按当前 mode 求值，决定集合是否纳入构建，未声明时默认启用。
 * @property skill - 集合下声明的技能启用与可选挂载配置映射。
 */
export interface CollectionOption {
  packageName: string
  mcp: boolean
  docs?: boolean
  enabled?: boolean | ((mode: CollectionMode) => boolean)
  skill: Record<string, CollectionSkillOption>
}

/**
 * 使用 defu 合并传入配置与默认配置，传入值优先，默认开启集合构建与集合文档生成。
 *
 * @param options - 集合内容与交付选项。
 * @returns 带默认启用与文档开关的集合配置。
 */
export function defineCollectionHandle<const T extends CollectionOption>(options: T) {
  return defu(options, { enabled: true, docs: true })
}

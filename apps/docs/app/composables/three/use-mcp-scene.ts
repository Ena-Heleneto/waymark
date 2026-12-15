import { Scene } from 'three'

/**
 * 管理首页 MCP 模型使用的 Three.js 场景、相机和渲染器。
 */
export function useMcpScene() {
  const scene = new Scene()

  const camera = new Camera({ fov: 40, aspect: 1, near: 0.1, far: 10, position: [0, 0, 3.4] })

  const renderer = new Renderer()

  return { scene, camera, renderer }
}

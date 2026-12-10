import type { Camera, Scene } from 'three'
import { WebGLRenderer } from 'three'

/**
 * 绑定场景的画布并管理 WebGL 渲染资源。
 */
export class Renderer {
  /**
   * 当前画布使用的 Three.js 渲染器。
   */
  private instance?: WebGLRenderer

  /**
   * 为画布初始化 WebGL 2，并清理初始化失败时已取得的上下文。
   *
   * @param canvas 场景当前使用的画布。
   * @returns 渲染器是否已绑定该画布。
   */
  attach(canvas: HTMLCanvasElement): boolean {
    if (this.instance)
      return this.instance.domElement === canvas && !this.instance.getContext().isContextLost()

    /**
     * 在渲染器构造失败时仍可释放已获取的上下文。
     */
    let context: WebGL2RenderingContext | null = null

    try {
      context = canvas.getContext('webgl2', { alpha: true, antialias: true })
      if (!context)
        return false

      this.instance = new WebGLRenderer({ canvas, context, alpha: true })
      return true
    }
    catch {
      context?.getExtension('WEBGL_lose_context')?.loseContext()
      return false
    }
  }

  /**
   * 用当前相机绘制一帧场景。
   *
   * @param scene 要绘制的 Three.js 场景。
   * @param camera 用于观察场景的 Three.js 相机。
   */
  render(scene: Scene, camera: Camera): void {
    if (!this.instance)
      throw new Error('请先为渲染器绑定画布')

    this.instance.render(scene, camera)
  }

  /**
   * 释放渲染器和当前画布的 WebGL 上下文。
   */
  dispose(): void {
    /**
     * 取出待释放的渲染器，确保重复清理时直接返回。
     */
    const instance = this.instance
    if (!instance)
      return

    this.instance = undefined
    instance.dispose()
    if (!instance.getContext().isContextLost())
      instance.forceContextLoss()
  }
}

import type { Vector3Tuple } from 'three'
import { PerspectiveCamera } from 'three'

/**
 * 场景提供的透视参数与初始位置。
 */
interface CameraOptions { fov?: number, aspect?: number, near?: number, far?: number, position?: Vector3Tuple }

/**
 * 持有一个场景使用的 Three.js 透视相机。
 */
export class Camera {
  /**
   * 供渲染器使用的底层透视相机。
   */
  readonly instance: PerspectiveCamera

  /**
   * 应用场景指定的投影参数和初始位置。
   *
   * @param options 场景的取景配置，省略时使用 Three.js 默认值。
   * @param options.fov 垂直视角，单位为度。
   * @param options.aspect 画布宽度与高度的比值。
   * @param options.near 近裁剪面的距离。
   * @param options.far 远裁剪面的距离。
   * @param options.position 相机初始位置的三个坐标分量。
   */
  constructor({ fov, aspect, near, far, position = [0, 0, 0] }: CameraOptions = {}) {
    this.instance = new PerspectiveCamera(fov, aspect, near, far)
    this.instance.position.set(...position)
  }
}

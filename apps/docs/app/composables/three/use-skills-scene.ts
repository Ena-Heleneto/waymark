import { DirectionalLight, ExtrudeGeometry, Group, HemisphereLight, Mesh, MeshStandardMaterial, Scene, Shape } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

/**
 * 创建带有立体文件夹的 Skills 场景。
 */
export function useSkillsScene() {
  const scene = new Scene()

  const camera = new Camera({ fov: 40, aspect: 1, near: 0.1, far: 10, position: [0, 0, 3.4] })

  const renderer = new Renderer()

  /**
   * 绘制带标签页的文件夹背板轮廓。
   */
  const backProfile = new Shape()
  backProfile.moveTo(-1, -0.65)
    .lineTo(1, -0.65)
    .lineTo(1, 0.47)
    .lineTo(-0.13, 0.47)
    .quadraticCurveTo(-0.28, 0.47, -0.35, 0.62)
    .quadraticCurveTo(-0.41, 0.76, -0.55, 0.76)
    .lineTo(-1, 0.76)
    .closePath()

  /**
   * 挤出背板轮廓，给边缘留出圆滑的倒角。
   */
  const back = new Mesh(
    new ExtrudeGeometry(backProfile, { depth: 0.08, bevelThickness: 0.045, bevelSize: 0.045, bevelSegments: 3 }),
    new MeshStandardMaterial({ color: 0xDE4E23, roughness: 0.64 }),
  )
  back.position.z = -0.25

  /**
   * 在封面上方露出一叠斜放的纸张。
   */
  const paper = new Mesh(
    new RoundedBoxGeometry(1.75, 1.23, 0.07, 2, 0.022),
    new MeshStandardMaterial({ color: 0xF6EDDB, roughness: 0.9 }),
  )
  paper.position.set(0.01, 0.045, -0.07)
  paper.rotation.z = 0.05

  /**
   * 将封面向前打开，让背板和纸张露出。
   */
  const front = new Mesh(
    new RoundedBoxGeometry(2.13, 1.05, 0.13, 4, 0.055),
    new MeshStandardMaterial({ color: 0xEC602C, roughness: 0.62 }),
  )
  front.position.set(0, -0.23, 0.19)
  front.rotation.x = 0.18

  /**
   * 在底部连接背板与封面。
   */
  const spine = new Mesh(new RoundedBoxGeometry(2.04, 0.13, 0.35, 3, 0.04), front.material)
  spine.position.set(0, -0.66, -0.04)

  /**
   * 文件夹的可见部件及需要释放的几何体和材质。
   */
  const parts = [back, paper, front, spine]

  /**
   * 把文件夹作为整体倾斜，露出纸张和侧面的厚度。
   */
  const folder = new Group()
  folder.add(...parts)
  folder.rotation.set(0.23, -0.42, -0.045)

  /**
   * 从左上方照出文件夹边缘和纸张的层次。
   */
  const keyLight = new DirectionalLight(0xFFEEE2, 2)
  keyLight.position.set(-3, 4, 5)
  scene.add(folder, keyLight, new HemisphereLight(0xFFFFFF, 0xB28F81, 1.5))

  /**
   * 释放试画模型的几何体和材质，共用材质只释放一次。
   */
  function disposeModel() {
    parts.forEach(part => part.geometry.dispose())
    new Set(parts.map(part => part.material)).forEach(material => material.dispose())
  }

  return { scene, camera, renderer, disposeModel }
}

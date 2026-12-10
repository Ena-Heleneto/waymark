<script setup lang="ts">
import type { Scene } from 'three'
import type { Camera } from '~/composables/three/camera'
import type { Renderer } from '~/composables/three/renderer'

/**
 * 区分 WebGL 不可用与场景绘制失败。
 */
type SceneFailure = 'webgl' | 'render'

/**
 * 描述场景组合函数交付的渲染与模型资源。
 */
interface SceneResources {
  scene: Scene
  camera: Camera
  renderer: Renderer
  disposeModel: () => void
}

/**
 * 由章节提供自己的场景组合函数。
 */
const props = defineProps<{ createScene: () => SceneResources }>()

/**
 * 向父组件报告首帧和失败，供章节切换视觉内容。
 */
const emit = defineEmits<{
  ready: []
  failure: [reason: SceneFailure]
}>()

/**
 * 画布绑定后只初始化一次，组件重渲染时不重复加载。
 */
let started = false

/**
 * 记录画布挂载期间取得的场景资源。
 */
let resources: SceneResources | undefined

/**
 * 释放当前的模型资源和 WebGL 渲染器。
 */
function disposeScene() {
  if (!resources)
    return

  /**
   * 先清除活动状态，再释放已取得的场景资源。
   */
  const { disposeModel, renderer } = resources
  resources = undefined

  disposeModel()
  renderer.dispose()
}

/**
 * 清理失败场景，并通知父组件恢复静态替代。
 */
function reportFailure(reason: SceneFailure) {
  disposeScene()
  emit('failure', reason)
}

/**
 * 将活动场景的 WebGL 上下文丢失报告为渲染不可用。
 */
function handleContextLoss() {
  if (resources)
    reportFailure('webgl')
}

/**
 * 等待客户端画布绑定，再创建场景并绘制首帧。
 */
function startScene(element: unknown) {
  if (started || !(element instanceof HTMLCanvasElement))
    return
  started = true

  try {
    resources = props.createScene()
    if (!resources.renderer.attach(element)) {
      reportFailure('webgl')
      return
    }

    resources.camera.instance.aspect = element.width / element.height
    resources.camera.instance.updateProjectionMatrix()
    resources.renderer.render(resources.scene, resources.camera.instance)
  }
  catch {
    reportFailure('render')
    return
  }

  emit('ready')
}

onBeforeUnmount(disposeScene)
</script>

<template>
  <canvas
    :ref="startScene" width="768" height="648" role="img"
    block="~" w="full" h="auto" @webglcontextlost="handleContextLoss"
  />
</template>

# 文档站技术图示

T007 已验收首页的 SSR 正文和静态图。T006 用最小客户端场景和临时验收页验证首帧、失败通知和资源释放。T008 将验证过的生命周期接到首页两章。 [T007 验收](implementation/T007.md#实际验收) · [T006 验收](implementation/T006.md#实际验收)

## 首页 3D 模型加载与独立回退

回退指模型不可用时在原章节显示静态图。T006 的验收页在服务端输出正文和静态图，收到首帧通知后显示画布，收到失败通知后恢复静态图。

`home.vue` 和 `section.vue` 负责首页的两章及图文布局。`model-scene.client.vue` 在浏览器绑定画布时初始化场景，每个实例独立持有该场景的渲染资源。 [首页](../../../apps/docs/app/pages/home.vue) · [章节组件](../../../apps/docs/app/components/home/section.vue) · [场景组件](../../../apps/docs/app/components/home/model-scene.client.vue)

```mermaid
flowchart TD
    A["SSR 输出正文和静态图"] --> B["客户端绑定画布并申请 WebGL 2"]
    B -->|可用| C["加载纹理并绘制首帧"]
    B -->|WebGL 不可用| E["释放已取得的资源并发出 failure"]
    C -->|绘制成功| D["发出 ready 并显示画布"]
    C -->|资源加载失败、绘制异常或上下文丢失| E
    D -->|上下文丢失| E
    E --> F["父组件显示静态图"]
    C -->|组件卸载| G["释放场景，后续加载回调直接返回"]
    D -->|组件卸载| G
```

T008 逐章验证故障隔离，检查失败章节的静态图与正文、另一章的模型和全局入口。T005 补验手机菜单在模型失败时的可达性。 [后续任务](tasks.md#phase-4-填充首页章节和-3d)

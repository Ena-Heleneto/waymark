import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { parse } from 'yaml'

/**
 * 读取发布入口的实际作业声明。
 * @returns {object} 当前发布流水线。
 */
function readReleasePipeline() {
  return parse(readFileSync(new URL('../../../../.github/workflows/skills-pipeline-release.yml', import.meta.url), 'utf8'))
}

/**
 * 沿作业实际引用找到由同次工作流提交提供的复合 Action。
 * @param {object} job 调用 Action 的作业。
 * @param {string} name 技能发布 Action 目录名。
 * @returns {object} 实际 Action 声明。
 */
function readSkillAction(job, name) {
  /**
   * 事件解析等前置步骤会排在调用 Action 之前，按引用定位而不是按位置。
   */
  const uses = `$/.github/actions/skill/${name}`
  const step = job.steps?.find(candidate => candidate.uses === uses)
  assert.ok(step, `作业缺少 ${uses} 步骤`)
  /**
   * 从作业引用读取实现，以便断言覆盖 Job 实际执行的步骤。
   */
  const action = parse(readFileSync(new URL(`../../../../${uses.slice(2)}/action.yml`, import.meta.url), 'utf8'))
  assert.equal(action.runs.using, 'composite')
  return action
}

/**
 * 构造 YAML 中保留原样的 GitHub Actions 表达式。
 * @param {string} source 表达式正文。
 * @returns {string} 包含外层标记的表达式。
 */
function actionsExpression(source) {
  return `\${{ ${source} }}`
}

test('发布入口按事件区分测试与生产目标', () => {
  /**
   * 单一发布入口同时承接测试和生产两类目标，目标由表达式直接判断。
   */
  const release = readReleasePipeline()
  /**
   * main 推送或复用调用显式指定 production 时选择生产，其他分支推送选择测试。
   */
  const production = actionsExpression('(inputs.target == \'production\' || (github.event_name == \'push\' && github.ref_name == \'main\')) && \'production\' || \'release\'')
  /**
   * 发布链只保留构建、定版和上传，失败由既有作业依赖中断后续执行。
   */
  const jobs = release.jobs

  assert.deepEqual(Object.keys(jobs), ['build', 'prepare-release', 'upload'])
  assert.equal(jobs.resolve, undefined)
  assert.equal(release.on.push, null)
  assert.equal(release.on.pull_request, undefined)
  assert.equal(release.on.workflow_call.inputs.target.default, 'test')
  /**
   * 流水线不再设测试门禁，复用调用也不再交接放行结果。
   */
  assert.equal(release.on.workflow_call.outputs, undefined)
  assert.equal(jobs.test, undefined)
  assert.equal(release.concurrency.group, `skills-publish-${actionsExpression('github.ref')}`)
  assert.equal(release.concurrency.queue, 'max')
  /**
   * 标签推送和分支删除不进入发布链。
   */
  assert.match(jobs.build.if, /!github\.event\.deleted/u)
  assert.match(jobs.build.if, /github\.ref_type == 'branch'/u)
  assert.match(jobs.build.if, /github\.run_attempt == 1/u)
  /**
   * 锚点在顶层 env 定义一次，三个作业的环境名共用同一别名。
   */
  assert.equal(release.env.PUBLISH_TARGET, production)
  for (const job of [jobs.build, jobs['prepare-release'], jobs.upload]) {
    assert.equal(job.environment, production)
    assert.equal(job.env, undefined)
  }
  /**
   * 下游步骤直接读取同一个作业环境变量得到 Vite 模式。
   */
  assert.equal(jobs.build.steps[0].with.mode, actionsExpression('env.PUBLISH_TARGET'))
})

test('构建、定版和上传沿同一次提交执行', () => {
  /**
   * 承接推送和复用调用的新发布流水线。
   */
  const release = readReleasePipeline()
  /**
   * 已退役的发布入口、测试配置和独立作业文件。
   */
  const retired = readdirSync(new URL('../../../../.github/workflows/', import.meta.url))
    .filter(name => name.startsWith('skills-deploy-')
      || name === 'skills-test.yml'
      || /^skills-job-(?:test|build|prepare-release|upload)\.yml$/u.test(name))
  /**
   * 发布入口直接编排的三个作业。
   */
  const { build, 'prepare-release': prepare, upload } = release.jobs

  assert.deepEqual(retired, [])
  /**
   * 三个业务作业及入口步骤保留失败中断，不允许忽略错误继续发布。
   */
  for (const job of [build, prepare, upload]) {
    assert.notEqual(job['continue-on-error'], true)
    assert.ok(job.steps.every(step => step['continue-on-error'] !== true))
  }
  /**
   * 构建直接采用本次推送或复用调用指定的提交；标签、删除和重试不能发布。
   */
  assert.equal(build.needs, undefined)
  assert.match(build.if, /github\.run_attempt == 1/u)
  assert.deepEqual(build.steps[0].with, {
    sourceRevision: actionsExpression('github.sha'),
    mode: actionsExpression('env.PUBLISH_TARGET'),
  })
  assert.equal(prepare.needs, 'build')
  assert.match(prepare.if, /needs\.build\.outputs\.sourceRevision == github\.sha/u)
  assert.equal(upload.needs, 'prepare-release')
  assert.match(upload.if, /github\.run_attempt == 1/u)
  assert.match(upload.if, /needs\.prepare-release\.outputs\.versionJson != ''/u)
  assert.equal(upload.steps.find(step => step.uses === '$/.github/actions/skill/upload').with.versionJson, actionsExpression('needs.prepare-release.outputs.versionJson'))
})

test('上传只读取目标环境的桶名与共用凭据', () => {
  /**
   * 目标环境决定可用的变量和凭据，测试与生产各自使用独立桶。
   */
  const { upload } = readReleasePipeline().jobs
  /**
   * 账号与凭据共用，桶名由当前环境提供，测试与生产各自写入独立桶。
   */
  const withValues = upload.steps.find(step => step.uses === '$/.github/actions/skill/upload').with

  assert.equal(withValues.r2AccountId, actionsExpression('vars.SKILL_DEPLOY_R2_ACCOUNT_ID'))
  /**
   * 先按发布目标选择变量名，再读取桶值，避免生产桶为空时回退到测试桶。
   */
  assert.equal(
    withValues.r2BucketName,
    actionsExpression(
      'vars[env.PUBLISH_TARGET == \'production\' && \'SKILL_DEPLOY_PROD_R2_BUCKET_NAME\' || \'SKILL_DEPLOY_RELEASE_R2_BUCKET_NAME\']',
    ),
  )
  assert.equal(withValues.r2AccessKeyId, actionsExpression('secrets.SKILL_DEPLOY_R2_ACCESS_KEY_ID'))
  assert.equal(withValues.r2SecretAccessKey, actionsExpression('secrets.SKILL_DEPLOY_R2_SECRET_ACCESS_KEY'))
})

test('构建 job 检出指定提交并在同次构建完成后上传 dist', () => {
  /**
   * 检出与制品上传在发布流水线的同一个构建作业。
   */
  const build = readReleasePipeline().jobs.build
  /**
   * 由构建作业调用的检出、构建和制品上传步骤。
   */
  const action = readSkillAction(build, 'build')
  /**
   * 实际检出步骤必须采用调用方提供的提交。
   */
  const checkout = action.runs.steps[0]
  /**
   * 构建步骤选择 Vite 模式，由 Vite 加载该模式的配置。
   */
  const bundle = action.runs.steps.find(step => step.name === '构建技能包')
  /**
   * Artifact 保存同次构建的完整产物目录。
   */
  const artifact = action.runs.steps.at(-1)

  assert.deepEqual(build.permissions, { contents: 'read' })
  assert.deepEqual(Object.keys(action.inputs).sort(), ['mode', 'sourceRevision'])
  assert.equal(action.inputs.sourceRevision.required, true)
  assert.equal(action.inputs.mode.required, true)
  assert.match(checkout.uses, /^actions\/checkout@/u)
  assert.equal(checkout.with.ref, actionsExpression('inputs.sourceRevision'))
  assert.equal(checkout.with['persist-credentials'], false)
  assert.deepEqual(Object.keys(action.outputs), ['sourceRevision'])
  assert.equal(action.outputs.sourceRevision.value, actionsExpression('steps.checkout.outputs.commit'))
  assert.deepEqual(build.outputs, { sourceRevision: actionsExpression('steps.build.outputs.sourceRevision') })
  /**
   * 测试门禁移除后构建自行安装依赖，不再接收同次锁文件制品。
   */
  assert.ok(action.runs.steps.every(step => step.with?.name !== 'skills-release-lock'))
  assert.ok(action.runs.steps.some(step => step.run === 'pnpm install --no-frozen-lockfile --ignore-scripts'))
  assert.deepEqual(bundle.env, { SKILLS_BUILD_MODE: actionsExpression('inputs.mode') })
  assert.match(bundle.run, /pnpm --filter @foundry\/skills run build --mode "\$SKILLS_BUILD_MODE"/u)
  assert.match(artifact.uses, /^actions\/upload-artifact@/u)
  assert.deepEqual(artifact.with, {
    'name': 'skills-build-dist',
    'path': 'packages/skills/dist/',
    'if-no-files-found': 'error',
    'include-hidden-files': true,
  })
})

test('定版和上传取得同次构建制品并通过流水线作业交接版本', () => {
  /**
   * 发布入口给定版和上传作业声明输入和输出。
   */
  const workflow = readReleasePipeline()
  /**
   * 定版生成版本记录，上传消费同次构建制品与定版输出。
   */
  const { 'prepare-release': prepare, upload } = workflow.jobs
  /**
   * 使用定版作业所调用的实际步骤。
   */
  const prepareAction = readSkillAction(prepare, 'prepare-release')
  /**
   * 使用上传作业所调用的实际步骤。
   */
  const uploadAction = readSkillAction(upload, 'upload')
  /**
   * 两个 Action 的首步下载同一份构建制品。
   */
  const downloads = [prepareAction.runs.steps[0], uploadAction.runs.steps[0]]

  /**
   * 逐个核对制品下载的同次范围及目标目录。
   */
  for (const download of downloads) {
    assert.match(download.uses, /^actions\/download-artifact@/u)
    assert.deepEqual(download.with, { name: 'skills-build-dist', path: `${actionsExpression('runner.temp')}/skills-build-dist` })
  }
  assert.equal(prepareAction.runs.steps.length, 2)
  assert.deepEqual(workflow.permissions, {})
  assert.deepEqual(prepare.permissions ?? workflow.permissions, {})
  assert.deepEqual(upload.permissions ?? workflow.permissions, {})
  assert.equal(prepare.steps[0].with, undefined)
  assert.equal(prepareAction.inputs, undefined)
  assert.equal(prepareAction.outputs.versionJson.value, actionsExpression('steps.version.outputs.versionJson'))
  assert.equal(prepare.outputs.versionJson, actionsExpression('steps.prepare.outputs.versionJson'))
  assert.equal(uploadAction.inputs.versionJson.required, true)
})

test('推送与复用调用按目标发布且拒绝重试、删除和标签事件', () => {
  /**
   * 从实际入口读取目标和构建条件，覆盖 main 推送不再依赖 PR 自动合并状态。
   */
  const workflow = readReleasePipeline()
  /**
   * 实际表达式仅使用布尔、字符串和空值比较，以下用相同语义的子集复验。
   */
  const expression = workflow.jobs.build.if.slice(3, -2).trim()
  /**
   * 发布目标表达式直接取自工作流，避免只检查预期字符串而遗漏事件结果。
   */
  const target = workflow.env.PUBLISH_TARGET.slice(3, -2).trim()
  /**
   * 普通 main 推送没有复用输入或 PR 上下文，仍应直接发布生产。
   */
  const snapshot = {
    inputs: {},
    github: {
      event_name: 'push',
      ref_name: 'main',
      run_attempt: 1,
      ref_type: 'branch',
      event: {
        deleted: false,
      },
    },
  }
  /**
   * 各组覆盖推送目标、复用输入或禁止发布条件，预期结果按入口约定给定。
   */
  const scenarios = [
    ['main 推送', () => {}, true, 'production'],
    ['其他分支推送', (context) => { context.github.ref_name = 'feature/skills' }, true, 'release'],
    ['复用默认测试目标', (context) => {
      context.github.ref_name = 'feature/skills'
      context.inputs.target = 'test'
    }, true, 'release'],
    ['复用显式生产目标', (context) => {
      context.github.ref_name = 'feature/skills'
      context.inputs.target = 'production'
    }, true, 'production'],
    ['main 推送优先选择生产', (context) => { context.inputs.target = 'test' }, true, 'production'],
    ['运行重试', (context) => { context.github.run_attempt = 2 }, false, 'production'],
    ['删除分支', (context) => { context.github.event.deleted = true }, false, 'production'],
    ['标签事件', (context) => {
      context.github.ref_type = 'tag'
      context.github.ref_name = 'v1.0.0'
    }, false, 'release'],
  ]
  for (const [name, mutate, expected, expectedTarget] of scenarios) {
    /**
     * 每组事件独立，执行真实入口条件而不复制其选择逻辑。
     */
    const context = structuredClone(snapshot)
    mutate(context)
    assert.equal(runInNewContext(expression, context, { timeout: 1000 }), expected, name)
    assert.equal(runInNewContext(target, context, { timeout: 1000 }), expectedTarget, name)
  }
})

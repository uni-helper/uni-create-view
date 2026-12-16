import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import template from '../out/template.js'

// 只覆盖不依赖 vscode 的模块: utils.ts 在扩展宿主外加载不了, generate.ts 的写盘顺序靠 F5 手工验证
const { createViewTemplate } = template
// out/ 是 tsc 的产物, 所以测试从编译结果导入; npm test 会先跑 compile
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'create-uniapp-view-'))

function fixture(name, content) {
  const file = path.join(tmp, name)
  fs.writeFileSync(file, content)
  return file
}

test('自定义模板: 没有标签时原样输出', () => {
  const file = fixture('static.vue', '<template><view>hi</view></template>\n')
  assert.equal(createViewTemplate({ customTemplate: file, name: 'demo' }), '<template><view>hi</view></template>\n')
})

test('自定义模板: 可以用 ejs 变量和属性片段', () => {
  const file = fixture('ejs.vue', '<view class="<%= options.name %>"></view><script<%- options.scriptAttrs %>></script><style<%- options.styleAttrs %>></style>')
  const output = createViewTemplate({
    customTemplate: file,
    name: 'my-page',
    template: 'vue3',
    typescript: true,
    setup: true,
    styleType: 'scss',
    scoped: true,
  })
  assert.equal(output, '<view class="my-page"></view><script lang="ts" setup></script><style lang="scss" scoped></style>')
})

test('自定义模板: 设了自定义模板后, template 的非法值不再报错', () => {
  const file = fixture('ignores-template.vue', 'static')
  assert.equal(createViewTemplate({ customTemplate: file, template: 'nonsense' }), 'static')
})

test('自定义模板: 文件不存在时报错并带出路径', () => {
  const missing = path.join(tmp, 'missing.vue')
  assert.throws(
    () => createViewTemplate({ customTemplate: missing }),
    error => error.message.includes(missing) && error.message.includes('不存在'),
  )
})

test('自定义模板: 指向目录时报错并带出路径', () => {
  // 只判 existsSync 的话这里会漏出 EISDIR, 报错里没有路径
  assert.throws(
    () => createViewTemplate({ customTemplate: tmp }),
    error => error.message.includes(tmp) && error.message.includes('不是文件'),
  )
})

test('内置模板: template 的非法值仍然报错', () => {
  assert.throws(() => createViewTemplate({ template: 'nonsense' }), /未知模板: nonsense/)
})

test('内置模板: 生成的每一行都不以空格结尾', () => {
  const keys = ['vue2', 'vue3', 'composition-api(vue2)']
  for (const key of keys) {
    for (const component of [false, true]) {
      for (const typescript of [false, true]) {
        const output = createViewTemplate({
          template: key,
          component,
          typescript,
          name: 'demo',
          styleType: 'css',
        })
        const bad = output.split('\n').filter(line => line !== line.trimEnd())
        assert.deepEqual(bad, [], `${key} ${component ? '组件' : '页面'} ts=${typescript} 有行尾空格`)
      }
    }
  }
})

test('nvue: 用 nvue 模板, 文字包在 text 里, 不走 vue 模板', () => {
  const output = createViewTemplate({
    nvue: true,
    name: 'demo',
    typescript: true,
    template: 'vue3',
    setup: true,
  })
  assert.match(output, /<text class="title">demo<\/text>/)
  assert.match(output, /flex: 1;/)
  assert.doesNotMatch(output, /defineComponent/)
})

test('nvue: 不校验 template 的非法值, 也不带 setup 属性', () => {
  const output = createViewTemplate({
    nvue: true,
    name: 'demo',
    template: 'nonsense',
    setup: true,
    typescript: true,
  })
  assert.match(output, /<script lang="ts">/)
  assert.doesNotMatch(output, /<script[^>]*setup/)
})

test('nvue: 页面与组件模板不同', () => {
  const page = createViewTemplate({ nvue: true, name: 'demo', typescript: true })
  const component = createViewTemplate({
    nvue: true,
    name: 'demo',
    typescript: true,
    component: true,
  })
  assert.match(component, /props: \{\}/)
  assert.doesNotMatch(page, /props: \{\}/)
  assert.notEqual(page, component)
})

test('nvue: 自定义模板仍然优先', () => {
  const file = fixture('nvue-custom.txt', '<view>custom</view>')
  assert.equal(createViewTemplate({ nvue: true, customTemplate: file, name: 'demo' }), '<view>custom</view>')
})

test('nvue: 根节点样式用固定 class, 不用用户输入拼选择器', () => {
  // 名称以数字开头时 .2fa 是非法选择器, 整条规则会被丢掉
  const output = createViewTemplate({ nvue: true, name: '2fa', typescript: true })
  assert.match(output, /\.page-root \{/)
  assert.doesNotMatch(output, /\.2fa/)
})

test('nvue: 自定义模板仍然拿到 setup 属性', () => {
  // nvue 只牵制内置模板, 用户文件要不要 setup 由它自己决定
  const file = fixture('nvue-custom-setup.txt', '<script<%- options.scriptAttrs %>></script>')
  const output = createViewTemplate({
    nvue: true,
    customTemplate: file,
    name: 'demo',
    template: 'vue3',
    setup: true,
    typescript: true,
  })
  assert.equal(output, '<script lang="ts" setup></script>')
})

test('uvue: 用 uvue 模板, 文字包在 text 里, 固定使用 setup 且不带 scoped', () => {
  const output = createViewTemplate({
    uvue: true,
    name: 'demo',
    typescript: true,
    template: 'nonsense',
    setup: false,
    scoped: true,
    styleType: 'css',
  })
  assert.match(output, /<text class="title">demo<\/text>/)
  assert.match(output, /<script lang="ts" setup>/)
  assert.match(output, /\.page-root \{/)
  assert.doesNotMatch(output, /\bscoped\b/)
  assert.doesNotMatch(output, /defineComponent/)
})

test('uvue: 关闭 typescript 时写 lang="js"', () => {
  const output = createViewTemplate({
    uvue: true,
    name: 'demo',
    typescript: false,
    styleType: 'css',
  })
  assert.match(output, /<script lang="js" setup>/)
})

test('uvue: 页面与组件模板不同', () => {
  const page = createViewTemplate({
    uvue: true,
    name: 'demo',
    typescript: true,
    styleType: 'css',
  })
  const component = createViewTemplate({
    uvue: true,
    name: 'demo',
    typescript: true,
    component: true,
    styleType: 'css',
  })
  assert.match(page, /\.page-root \{/)
  assert.match(component, /\.component-root \{/)
  assert.doesNotMatch(component, /\.page-root \{/)
  assert.notEqual(page, component)
})

test('uvue: 自定义模板仍然优先', () => {
  const file = fixture('uvue-custom.txt', '<view>custom</view>')
  assert.equal(createViewTemplate({ uvue: true, customTemplate: file, name: 'demo' }), '<view>custom</view>')
})

test('uvue: 自定义模板也能通过 scriptAttrs 拿到 js 语言属性', () => {
  const file = fixture('uvue-custom-script.txt', '<script<%- options.scriptAttrs %>></script>')
  const output = createViewTemplate({
    uvue: true,
    customTemplate: file,
    name: 'demo',
    template: 'vue3',
    setup: true,
    typescript: false,
  })
  assert.equal(output, '<script lang="js" setup></script>')
})

test('uvue: 根节点样式用固定 class, 不用用户输入拼选择器', () => {
  const output = createViewTemplate({
    uvue: true,
    name: '2fa',
    typescript: true,
    styleType: 'css',
  })
  assert.match(output, /\.page-root \{/)
  assert.doesNotMatch(output, /\.2fa/)
})

test('uvue: 生成的每一行都不以空格结尾', () => {
  for (const component of [false, true]) {
    for (const typescript of [false, true]) {
      const output = createViewTemplate({
        uvue: true,
        name: 'demo',
        component,
        typescript,
        styleType: 'css',
      })
      const bad = output.split('\n').filter(line => line !== line.trimEnd())
      assert.deepEqual(bad, [], `uvue ${component ? '组件' : '页面'} ts=${typescript} 有行尾空格`)
    }
  }
})

test('nvue 与 uvue 不能同时启用', () => {
  assert.throws(
    () => createViewTemplate({ nvue: true, uvue: true, name: 'demo' }),
    /不能同时启用 nvue 和 uvue/,
  )
})

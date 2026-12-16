/**
 * uvue 组件模板。
 *
 * 同 uvue 页面模板：固定使用 `<script setup>`，文字放在 text 里，样式不加 scoped。
 * 组件根节点不写 flex: 1，尺寸交给使用它的父级。
 * 根节点样式挂在固定 class `component-root` 上，不用用户输入的名称拼选择器。
 */
const template = `\
<template>
  <view class="<%- options.name %> component-root">
    <text class="title"><%- options.name %></text>
  </view>
</template>

<script<%- options.scriptAttrs %>>
</script>

<style<%- options.styleAttrs %>>
.component-root {
  flex-direction: column;
}
.title {
  font-size: 28rpx;
  color: #333333;
}
</style>\
`
export default template

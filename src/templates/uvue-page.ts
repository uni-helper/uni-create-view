/**
 * uvue 页面模板。
 *
 * uni-app x 蒸汽模式只支持组合式 API，所以模板固定使用 `<script setup>`。
 * App 平台只支持 CSS 子集：view 默认宽高为 0，文字放在 text 里才能显示。
 * 非 web 平台不支持 CSS scoped，所以样式不加 scoped。
 *
 * 根节点的样式挂在固定 class `page-root` 上，不用用户输入的名称拼选择器：
 * `2fa` 这种名字拼出来是非法选择器，整条规则会被丢掉，页面变成空白。
 */
const template = `\
<template>
  <view class="<%- options.name %> page-root">
    <text class="title"><%- options.name %></text>
  </view>
</template>

<script<%- options.scriptAttrs %>>
</script>

<style<%- options.styleAttrs %>>
.page-root {
  flex: 1;
  background-color: #ffffff;
}
.title {
  margin-top: 20rpx;
  font-size: 32rpx;
  color: #333333;
}
</style>\
`
export default template

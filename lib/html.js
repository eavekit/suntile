// 模板工具：html`` 默认转义插入的值，raw() 原样输出
class Raw { constructor(text) { this.text = text } toString() { return this.text } }
export const esc = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
export const raw = text => new Raw(String(text))
const put = value => value == null || value === false || value === true ? '' : value instanceof Raw ? value.text : Array.isArray(value) ? value.map(put).join('') : esc(value)
export const html = (parts, ...values) => raw(parts.reduce((out, part, i) => out + put(values[i - 1]) + part))

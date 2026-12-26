// 自带评论框的访客登录。后台说要登录才加载。名字和邮箱跟着账号走，表单里那几栏收起来
const el = (tag, more = {}, ...inside) => { const node = Object.assign(document.createElement(tag), more); node.append(...inside); return node }
const FAIL = { failed: '登录失败，请重试或更换登录方式', slow: '尝试次数过多，请 1 小时后重试' }

/** changed() 是换了人以后重新取一遍评论 */
export default ({ form, login, edit, remove, changed }) => {
  const door = el('div', { className: 'door' }), who = el('p', { className: 'as' }), fields = [...form.querySelectorAll('input:not([name=website])')]
  form.before(door); form.prepend(who)
  let me, drawn = false
  const bad = el('output'), button = (text, run) => el('button', { type: 'button', className: 'quiet', onclick: () => act(run) }, text)
  const act = async run => { door.inert = true; bad.textContent = ''; try { await run() } catch (error) { bad.textContent = error.message; if (error.status === 401) await look() } door.inert = false }
  // 每一步都是一栏加一个按钮
  const step = (title, input, text, run, ...more) => {
    const field = el('input', { required: true, ariaLabel: title, placeholder: title, ...input })
    door.replaceChildren(el('form', { onsubmit: event => { event.preventDefault(); act(() => run(field.value.trim())) } }, el('p', {}, field, ' ', el('button', {}, text), ...more.flatMap(one => [' ', one]))), bad)
    return field
  }
  const enter = async got => { if (got.step === 'name') name(''); else { await changed(); form.text.focus() } }
  const name = hint => step('昵称', { value: hint, maxLength: 24, autocomplete: 'nickname' }, '完成', async value => enter(await login.setName(value))).focus()
  const code = mail => step('6 位验证码', { inputMode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9]{6}', maxLength: 6 }, '登录', async value => enter(await login.enterCode(value)), button('更换邮箱', start)).focus()
  let ways = []
  const start = () => {
    const github = ways.includes('github') ? [el('a', { href: login.github(location.pathname) }, 'GitHub 登录')] : []
    if (ways.includes('mail')) step('邮箱', { type: 'email', autocomplete: 'email', maxLength: 200 }, '获取验证码', async mail => { await login.sendCode(mail); code(mail) }, ...github)
    else door.replaceChildren(el('p', {}, ...github.length ? github : ['登录暂不可用，请稍后重试']), bad)
    if (ways.length) door.prepend(el('p', {}, '登录后即可评论'))
  }
  const out = async run => { await run(); await changed() }
  const leaving = () => who.replaceChildren('账号和邮箱将立即删除，无法恢复。请选择已发表评论的处理方式。', ask('保留评论并匿名', () => out(() => login.remove('keep'))), ' ', ask('同时删除评论', () => out(() => login.remove('delete'))), ' ', ask('取消', seat))
  const say = form.querySelector('output'), ask = (text, run) => el('button', { type: 'button', className: 'quiet', onclick: async () => { try { await run() } catch (error) { say.textContent = error.message } } }, text)
  const seat = () => who.replaceChildren(el('b', {}, me.name), ' ', ask('退出', () => out(() => login.leave())), ' ', ask('注销账号', leaving))
  const look = async away => {
    const got = away ? { me: null, ways: [] } : await login.me().catch(() => ({ me: null, ways: [] })), was = me?.name
    me = got.me; ways = got.ways
    form.hidden = !me; door.hidden = Boolean(me)
    for (const field of fields) { field.disabled = true; field.hidden = true }
    if (me) { if (!drawn || was !== me.name || !who.firstChild) seat(); drawn = true; return }
    if (drawn && was === undefined) return // 正填着的那一步别换掉
    drawn = true
    if (got.step === 'name') name(got.hint || ''); else start()
    const at = new URL(location.href), how = at.searchParams.get('login')
    if (how) { at.searchParams.delete('login'); history.replaceState(history.state, '', at); bad.textContent = FAIL[how] || FAIL.failed }
  }
  return {
    look,
    /** 自己的评论后面多两个按钮。改过要重新审，删要点两下 */
    own(item, text) {
      const change = ask('编辑', () => {
        const done = ask('保存', async () => { await edit(item.id, area.value.trim()); say.textContent = '评论已提交，审核后显示'; await changed() }), area = el('textarea', { rows: 4, maxLength: 500, value: item.text, ariaLabel: '评论内容' })
        done.className = ''; change.hidden = true
        text.replaceChildren(area, ' ', done); area.focus()
      })
      const gone = ask('删除', async () => {
        if (gone.textContent === '删除') { gone.textContent = '确认删除'; gone.addEventListener('blur', () => { gone.textContent = '删除' }, { once: true }); return }
        await remove(item.id); await changed()
      })
      return [' ', change, ' ', gone]
    }
  }
}

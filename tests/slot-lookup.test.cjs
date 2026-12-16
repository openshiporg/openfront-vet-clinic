const test = require('node:test')
const assert = require('node:assert/strict')
const ts = require('typescript')
const src = require('node:fs').readFileSync('features/platform/schedule/screens/MoveAppointment.tsx', 'utf8')
// Just the date and lookup controls. No appointment action is compiled or called.
const start = src.indexOf('<div className="flex flex-wrap items-end gap-2">')
const end = src.indexOf('{slots ?', start)
assert.ok(start >= 0 && end > start)
const output = ts.transpileModule('export const controls = () => (' + src.slice(start, end) + ')', {
  fileName: 'controls.tsx', reportDiagnostics: true,
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX},
})
assert.deepEqual(output.diagnostics, [])
function fixture(lookup, pending = false) {
  const state = {from: '2030-01-01', slots: ['old'], error: 'stale'}
  const props = {pending, from: state.from, locationId:'room', typeId:'type', cn:()=>'', pillClass:'', start:f=>f(),
    setFrom:x=>state.from=x, setSlots:x=>state.slots=x, setError:x=>state.error=x, searchSlots:lookup}
  const out = {}
  Function('exports','require', ...Object.keys(props), output.outputText)(out, require, ...Object.values(props))
  const [label, find, close] = out.controls().props.children
  return {state, date:label.props.children[1].props, find:find.props, close:close.props}
}
test('date edit clears old results and errors', () => {
  const f = fixture()
  f.date.onChange({target:{value:'2030-01-02'}})
  assert.deepEqual(f.state,{from:'2030-01-02',slots:null,error:''})
})
test('failed read discards stale results', async () => {
  const f = fixture(async()=>({ok:false,error:'failed'}))
  await f.find.onClick()
  assert.deepEqual([f.state.slots,f.state.error],[null,'failed'])
})
test('rejected read offers retry without leaking details', async () => {
  const f = fixture(async()=>{throw Error('offline')})
  await f.find.onClick()
  assert.deepEqual([f.state.slots,f.state.error],[null,'Could not load times. Try again.'])
})
test('date and close controls wait while pending', () => {
  const f = fixture(undefined,true)
  for (const item of [f.date,f.find,f.close]) assert.equal(item.disabled,true)
})
test('successful read uses the same search arguments', async () => {
  const f = fixture(async(...args)=>{assert.deepEqual(args,['room','type','2030-01-01']);return {ok:true,slots:['new']}})
  await f.find.onClick()
  assert.deepEqual([f.state.slots,f.state.error],[['new'],''])
})

import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { Button } from './components/ui/button'
import { Input } from './components/ui/input'
import { Textarea } from './components/ui/textarea'

export function mountEditor(dialog,{old,label,help,labels,initial=old,duplicate}){
  const root=createRoot(dialog)
  flushSync(()=>root.render(<form>
    <h2 id="editor-title">{duplicate?'Duplicar':old?'Editar':'Criar'} {label.toLowerCase()}</h2>
    <p>{help}</p>
    <label>Nome<Input required maxLength={60} autoFocus defaultValue={initial?.[0] ?? ''} className="h-10"/></label>
    {labels.map((text,i)=><label key={text}>{text}
      <Textarea required rows={i?6:2} defaultValue={initial?.[i+1] ?? ''}/>
    </label>)}
    <p role="alert"></p>
    <footer>
      <Button type="button" variant="outline" onClick={()=>dialog.close()}>Cancelar</Button>
      <Button type="submit" className="primary">{duplicate?'Criar cópia':'Salvar'}</Button>
    </footer>
  </form>))
  dialog.setAttribute('aria-labelledby','editor-title')
  dialog.onclose=()=>{root.unmount();dialog.remove()}
}

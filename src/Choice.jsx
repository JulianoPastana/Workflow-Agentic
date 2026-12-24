import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select'

// Radix reserves the empty string for its placeholder. An empty option
// here is a real choice that clears the reference on a workflow stage.
export function Choice({label,value,options,onChange,disabled,id}){
  return <Select disabled={disabled} value={'v:'+value} onValueChange={key=>onChange(key.slice(2))}>
    <SelectTrigger aria-label={label} id={id}><SelectValue/></SelectTrigger>
    <SelectContent aria-label={label}>
      {options.map(([key,text])=><SelectItem value={'v:'+key} key={key}>{text}</SelectItem>)}
    </SelectContent>
  </Select>
}

import Markdown from 'react-markdown'
import gfm from 'remark-gfm'

const components={
  a:({href,children})=>/^https?:\/\//i.test(href || '')
    ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
    : <span>{children}</span>,
  img:({alt})=><em>{alt || 'Imagem externa'}</em>,
  table:({children})=><div className="table-scroll"><table>{children}</table></div>
}
export default function Instructions({body}){
  return <div className="skill-markdown">
    <Markdown skipHtml remarkPlugins={[gfm]} components={components}>{body}</Markdown>
  </div>
}

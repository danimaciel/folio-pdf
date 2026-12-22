import {compareDocs} from './comparar.mjs?v=1'
self.onmessage=({data:[a,b]})=>postMessage(compareDocs(a,b))

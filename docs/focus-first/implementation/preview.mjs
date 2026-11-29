// Disposable loopback preview. No production API or user database is used.
import {startPreview} from '../../../tests/preview.mjs';
const {url}=await startPreview(8095);
console.log('Focus-first local candidate:',url+'/?guest=1');

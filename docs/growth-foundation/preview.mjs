import {startPreview} from '../../tests/preview.mjs';
let preview;
try{preview=await startPreview(8092)}catch(error){if(error.code!=='EADDRINUSE')throw error;preview=await startPreview()}
console.log('Prep Desk foundation: '+preview.url+'/?guest=1');

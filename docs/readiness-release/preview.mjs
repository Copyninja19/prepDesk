import {startPreview} from '../../tests/preview.mjs';
let preview;
try{preview=await startPreview(8093)}catch(error){if(error.code!=='EADDRINUSE')throw error;preview=await startPreview()}
console.log('Prep Desk readiness candidate: '+preview.url+'/?guest=1');

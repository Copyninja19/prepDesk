import {mkdir,readFile,writeFile} from 'node:fs/promises';
const icons=['calendar-days','timer','target','list-todo','book-open','chart-no-axes-column','graduation-cap','briefcase-business','dumbbell','utensils','folder','chevron-down','chevron-right','plus','check','search','sun','moon','maximize','headphones','x','settings-2','play','pause','arrow-left','arrow-up-right','arrow-up','arrow-down','coffee'];
await mkdir('docs/prepdesk-3/icons',{recursive:true});
await Promise.all(icons.map(async name=>{const response=await fetch('https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/'+name+'.svg');if(!response.ok)throw Error(name+' '+response.status);await writeFile('docs/prepdesk-3/icons/'+name+'.svg',await response.text())}));
const license=await fetch('https://raw.githubusercontent.com/lucide-icons/lucide/main/LICENSE');if(!license.ok)throw Error('License download failed');await writeFile('docs/prepdesk-3/icons/LICENSE.txt',await license.text());
console.log('Downloaded '+icons.length+' official Lucide SVGs and license.');

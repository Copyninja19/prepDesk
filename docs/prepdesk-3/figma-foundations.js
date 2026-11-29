await figma.setCurrentPageAsync(await figma.getNodeByIdAsync('5:2'));
const svgs=__SVG_ICONS__;
const components={};
for(const [theme,start]of [['Light',3],['Dark',17]]){
 const keys=['canvas','sidebar','surface','ink','muted','line','accent','onaccent','sage','terracotta'];
 const v=Object.fromEntries(keys.map((key,i)=>[key,$fig.getVar('VariableID:6:'+(start+i))]));
 const fill=key=>[{type:'SOLID',color:v[key]}];
 const T=(name,size=14,role='ink',family='Geist')=>$fig.text({name,characters:name,fontName:{family,style:'Regular'},fontSize:size,fills:fill(role)});
 const glyphs={};
 for(const [index,name] of ['calendar-days','timer','target','list-todo','book-open','chart-no-axes-column','graduation-cap','briefcase-business','dumbbell','utensils','search','sun','moon','maximize','x','play','pause','headphones','arrow-left','arrow-up-right'].entries()){
  glyphs[name]=$fig.svgComponent(svgs[name].replace('stroke="currentColor"','stroke="'+(theme==='Dark'?'#a6a79f':'#6b7068')+'"'),{name:'3.0 / '+theme+' / Icon / '+name,x:4100+index*35,y:theme==='Light'?0:200});
 }
 const nav=$fig.component({name:'3.0 / '+theme+' / Navigation row',x:4100,y:theme==='Light'?60:260,width:194,height:43,layoutMode:'HORIZONTAL',paddingLeft:12,paddingRight:12,itemSpacing:11,counterAxisAlignItems:'CENTER',fills:[]},[$fig.instance(glyphs['calendar-days'],{width:18,height:18}).instanceSwapProp('Icon'),T('Label',13,'muted').textProp('Label')]);
 const selected=$fig.component({name:'3.0 / '+theme+' / Selected navigation row',x:4350,y:theme==='Light'?60:260,width:194,height:43,layoutMode:'HORIZONTAL',paddingLeft:12,paddingRight:12,itemSpacing:11,counterAxisAlignItems:'CENTER',fills:fill('surface'),cornerRadius:6},[$fig.instance(glyphs['calendar-days'],{width:18,height:18}).instanceSwapProp('Icon'),T('Label',13).textProp('Label')]);
 const task=$fig.component({name:'3.0 / '+theme+' / Task row',x:4100,y:theme==='Light'?350:470,width:690,height:75,layoutMode:'HORIZONTAL',paddingTop:14,paddingBottom:14,itemSpacing:12,counterAxisAlignItems:'CENTER',fills:[]},[$fig.ellipse({width:25,height:25,fills:[],strokes:fill('muted'),strokeWeight:1}),$fig.autoLayout({layoutMode:'VERTICAL',layoutSizingHorizontal:'FILL',itemSpacing:6,fills:[]},[T('Task title',14).textProp('Title'),T('Category · 25 min',11,'muted').textProp('Meta')]),$fig.instance(glyphs.play,{width:18,height:18})]);
 const button=$fig.component({name:'3.0 / '+theme+' / Primary action',x:4100,y:theme==='Light'?600:690,width:130,height:44,layoutMode:'HORIZONTAL',primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',paddingLeft:14,paddingRight:14,fills:fill('accent'),cornerRadius:5},[T('Begin focus',12,'onaccent').textProp('Label')]);
 const secondary=$fig.component({name:'3.0 / '+theme+' / Secondary action',x:4270,y:theme==='Light'?600:690,width:130,height:44,layoutMode:'HORIZONTAL',primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',paddingLeft:12,paddingRight:12,fills:[],strokes:fill('line'),strokeWeight:1,cornerRadius:5},[T('Set up session',12).textProp('Label')]);
 const day=$fig.component({name:'3.0 / '+theme+' / Day',x:4470,y:theme==='Light'?600:690,width:47,height:60,layoutMode:'VERTICAL',primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',itemSpacing:3,fills:[]},[T('Mon',10,'muted').textProp('Day'),T('16',16).textProp('Date')]);
 const chosenDay=$fig.component({name:'3.0 / '+theme+' / Selected day',x:4540,y:theme==='Light'?600:690,width:47,height:60,layoutMode:'VERTICAL',primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',itemSpacing:3,fills:fill('accent'),cornerRadius:6},[T('Fri',10,'onaccent').textProp('Day'),T('20',16,'onaccent').textProp('Date')]);
 components[theme]={glyphs,nav,selected,task,button,secondary,day,chosenDay};
}
await $fig.done();
return Object.fromEntries(Object.entries(components).map(([theme,c])=>[theme,Object.fromEntries(Object.entries(c).map(([name,node])=>[name,name==='glyphs'?Object.fromEntries(Object.entries(node).map(([n,p])=>[n,p.node.id])):node.node.id]))]));

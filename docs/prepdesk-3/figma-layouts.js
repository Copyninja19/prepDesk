await figma.setCurrentPageAsync(await figma.getNodeByIdAsync('5:2'));
const C=__COMPONENTS__;
const plusSvg=__PLUS_SVG__;
const screens={};
const navItems=[['Today','calendar-days'],['Focus','timer'],['Goals','target'],['Planner','list-todo'],['Practice Library','book-open'],['Insights','chart-no-axes-column']];
for(const [theme,start,x]of [['Light',3,0],['Dark',17,2000]]){
 const ids=C[theme],roles=['canvas','sidebar','surface','ink','muted','line','accent','onaccent','sage','terracotta'];
 const v=Object.fromEntries(roles.map((key,i)=>[key,$fig.getVar('VariableID:6:'+(start+i))]));
 const fill=role=>[{type:'SOLID',color:v[role]}];
 const T=(text,size=14,role='ink',serif=false,props={})=>$fig.text({name:text,characters:text,fontName:{family:serif?'Instrument Serif':'Geist',style:'Regular'},fontSize:size,fills:fill(role),...props});
 const I=(name,size=18)=>$fig.instance(ids.glyphs[name],{width:size,height:size});
 const row=(name,children,opts={})=>$fig.autoLayout({name,layoutMode:'HORIZONTAL',itemSpacing:12,counterAxisAlignItems:'CENTER',fills:[],...opts},children);
 const col=(name,children,opts={})=>$fig.autoLayout({name,layoutMode:'VERTICAL',itemSpacing:16,fills:[],...opts},children);
 const B=(label,primary=true,width=130)=>$fig.instance(primary?ids.button:ids.secondary,{width,props:{Label:label}});
 const nav=(label,glyph,active=false)=>$fig.instance(active?ids.selected:ids.nav,{props:{Label:label,Icon:ids.glyphs[glyph]}});
 const mobileItem=$fig.component({name:'3.0 / '+theme+' / Phone navigation',x:4680,y:theme==='Light'?0:100,width:65,height:51,layoutMode:'VERTICAL',primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',itemSpacing:4,fills:[]},[$fig.instance(ids.glyphs['calendar-days'],{width:19,height:19}).instanceSwapProp('Icon'),T('Today',9,'muted').textProp('Label')]);
 const task=(title,meta,width)=>$fig.instance(ids.task,{width,props:{Title:title,Meta:meta}});
 const days=(phone=false)=>row('Planning week',['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day,i)=>$fig.instance(i===4?ids.chosenDay:ids.day,{width:phone?41:47,height:phone?55:60,props:{Day:day,Date:String(16+i)}})),{itemSpacing:phone?0:5,...(phone?{width:348,primaryAxisAlignItems:'SPACE_BETWEEN'}:{})});
 const sidebar=()=>col('Grouped sidebar',[
  row('Brand',[I('book-open',24),T('Prep Desk.',22)],{paddingLeft:12,paddingBottom:20}),
  col('Your desk',[T('YOUR DESK',10,'muted'),...navItems.map(([n,i])=>nav(n,i,n==='Today'))],{itemSpacing:3,paddingBottom:20}),
  col('Workspaces',[T('WORKSPACES',10,'muted'),nav('Student','graduation-cap'),nav('Work','briefcase-business'),nav('Activities','dumbbell')],{itemSpacing:3}),
  row('Manage workspaces',[T('+',20,'muted'),T('Organize your desk',12,'muted')],{paddingTop:20,paddingLeft:12})
 ],{width:230,height:970,paddingTop:28,paddingLeft:18,paddingRight:18,fills:fill('sidebar')});
 const quickFocus=phone=>col('Compact focus entry',[
  T('NEXT FOCUS · 25 MIN',10,'muted'),
  T('Draft the opening argument',27,'ink',true,{width:phone?306:248,textAutoResize:'HEIGHT'}),
  T('Finish my research proposal',11,'muted'),
  row('Focus actions',[B('Begin focus',true,120),T('Set up session',11,'accent'),I('arrow-up-right',14)],{itemSpacing:10})
 ],{width:phone?348:300,paddingTop:25,paddingBottom:25,paddingLeft:phone?21:26,paddingRight:phone?21:26,itemSpacing:12,fills:fill('surface'),cornerRadius:8});
 const upcoming=()=>col('Upcoming events',[
  T('On your horizon',16),
  row('Assessment date',[col('Date',[T('23',23,'terracotta'),T('NOV',9,'muted')],{itemSpacing:0,width:34}),col('Assessment',[T('Statistics assessment',13),T('Student · Research methods · 10:00',11,'muted')],{itemSpacing:4})]),
  row('Meeting date',[col('Date',[T('24',23,'terracotta'),T('NOV',9,'muted')],{itemSpacing:0,width:34}),col('Meeting',[T('Project review',13),T('Work · Client project · 14:00',11,'muted')],{itemSpacing:4})]),
  row('Planner link',[T('Open the planner',12,'accent'),I('arrow-up-right',14)],{primaryAxisAlignItems:'SPACE_BETWEEN',width:300})
 ],{width:300,itemSpacing:22});
 const goalSummary=width=>col('Goal progress from shared tasks',[
  row('Goal title',[T('Moving forward',16),T('All goals',12,'accent')],{width,primaryAxisAlignItems:'SPACE_BETWEEN'}),
  col('Research goal',[T('Finish my research proposal',13),T('2 of 5 steps complete',11,'muted'),$fig.frame({name:'Progress track',width:200,height:3,fills:fill('line')},[$fig.rectangle({name:'2 of 5',width:80,height:3,fills:fill('accent')})])],{itemSpacing:8}),
  col('Project goal',[T('Launch the client project',13),T('0 of 1 steps complete',11,'muted')],{itemSpacing:8})
 ],{width,itemSpacing:22,paddingTop:25});
 const moreItem=$fig.component({name:'3.0 / '+theme+' / More navigation',x:4770,y:theme==='Light'?0:100,width:65,height:51,layoutMode:'VERTICAL',primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',itemSpacing:4,fills:[]},[$fig.svg(plusSvg.replace('stroke="currentColor"','stroke="'+(theme==='Dark'?'#a6a79f':'#6b7068')+'"'),{width:19,height:19}),T('More',9,'muted')]);
 const phoneNav=()=>row('Persistent phone navigation',[
  ['Today','calendar-days'],['Planner','list-todo'],['Focus','timer'],['Library','book-open'],['More','x']
 ].map(([n,i])=>n==='More'?$fig.instance(moreItem):$fig.instance(mobileItem,{props:{Label:n,Icon:ids.glyphs[i]}})),{width:390,height:69,paddingLeft:12,paddingRight:12,itemSpacing:8,fills:fill('canvas')});
 const studyBar=width=>row('Study disclosure',[T('PREP DESK 3.0 · Navigation & Focus study',9,'muted')],{width,height:30,paddingLeft:23,fills:fill('sidebar')});
 const taskList=width=>col('Shared daily task list',[
  row('Task heading',[T('Your plan',16),T('3 remaining',11,'muted')],{width,primaryAxisAlignItems:'SPACE_BETWEEN'}),
  task('Draft the opening argument','Writing · 09:30 · 50 min',width),
  task('Review the client’s feedback','Project work · 11:30 · 25 min',width),
  task('An easy evening run','Running · 17:00 · 30 min',width)
 ],{width,itemSpacing:0});
 const topbar=(phone=false)=>row('Workspace header',phone?[T('Prep Desk.',20),row('Actions',[I('search',19),I(theme==='Dark'?'sun':'moon',19)],{itemSpacing:22})]:[T('Your desk / Today',12,'muted'),row('Actions',[I('search',18),T('Search   ⌘ K',12,'muted'),I(theme==='Dark'?'sun':'moon',20)],{itemSpacing:13})],{width:phone?348:1118,height:phone?70:82,primaryAxisAlignItems:'SPACE_BETWEEN'});
 const desktop=$fig.frame({name:'3.0 / Desktop / Today / '+theme,x,y:0,width:1440,height:1000,layoutMode:'VERTICAL',fills:fill('canvas'),clipsContent:true},[
  studyBar(1440),row('Workspace shell',[sidebar(),col('Workspace body',[
   topbar(),col('Today content',[
    row('Page title',[col('Date and page',[T('Today',30),T('Friday, 20 November',12,'muted')],{itemSpacing:5}),B('Plan your day',false,135)],{width:1118,primaryAxisAlignItems:'SPACE_BETWEEN'}),
    row('Week navigation',[T('16 — 22 November',12,'muted'),days()],{width:1118,primaryAxisAlignItems:'SPACE_BETWEEN'}),
    row('Daily work and context',[col('Plan and goals',[taskList(776),goalSummary(776)],{width:776,itemSpacing:12}),col('Focus and horizon',[quickFocus(false),upcoming()],{width:300,itemSpacing:32})],{counterAxisAlignItems:'MIN',itemSpacing:42})
   ],{width:1118,itemSpacing:34,paddingTop:23})
  ],{width:1210,height:970,paddingLeft:46,paddingRight:46,itemSpacing:0})],{width:1440,height:970,itemSpacing:0,counterAxisAlignItems:'MIN'})
 ]);
 const phone=$fig.frame({name:'3.0 / Phone / Today / '+theme,x:x+1500,y:0,width:390,height:844,layoutMode:'VERTICAL',fills:fill('canvas'),clipsContent:true},[
  studyBar(390),col('Phone content',[
   topbar(true),row('Page heading',[col('Page',[T('Today',28),T('Friday, 20 November',12,'muted')],{itemSpacing:5}),B('Plan your day',false,118)],{width:348,primaryAxisAlignItems:'SPACE_BETWEEN'}),
   days(true),quickFocus(true),taskList(348),goalSummary(348)
  ],{width:390,paddingLeft:21,paddingRight:21,itemSpacing:24}),
  phoneNav().set({layoutPositioning:'ABSOLUTE',x:0,y:775})
 ]);
 screens['desktop-today-'+theme.toLowerCase()]=desktop;screens['phone-today-'+theme.toLowerCase()]=phone;
 for(const [device,width,height,bg,px]of [['desktop',1440,1000,desktop,x],['phone',390,844,phone,x+1500]]){
  const isPhone=device==='phone',ring=isPhone?270:300;
  const dial=$fig.frame({name:'Countdown · full duration remaining',width:ring,height:ring,fills:[]},[
   $fig.ellipse({name:'Remaining time',x:7,y:7,width:ring-14,height:ring-14,fills:[],strokes:fill('accent'),strokeWeight:1.6}),
   col('Precise time',[T('POMODORO · INTERVAL 1 OF 4',9,'muted'),T('25:00',isPhone?74:82),T('Time remaining',10,'muted')],{x:0,y:isPhone?80:92,width:ring,counterAxisAlignItems:'CENTER',itemSpacing:5})
  ]);
  const focus=$fig.frame({name:'3.0 / '+(isPhone?'Phone':'Desktop')+' / Focus / '+theme,x:px,y:1100,width,height,fills:fill('canvas'),clipsContent:true},[
   bg.clone({name:'Dimmed workspace context',x:0,y:0,opacity:.055,effects:[{type:'LAYER_BLUR',radius:8,visible:true}]}),
   row('Focus header',[row('Return',[I('arrow-left',17),T('Back to your desk',12,'muted')]),row('Focus controls',[I('maximize',20),I('x',21)],{itemSpacing:24})],{x:isPhone?20:48,y:30,width:width-(isPhone?40:96),height:30,primaryAxisAlignItems:'SPACE_BETWEEN'}),
   col('Immersive Focus',[
    row('Linked goal',[I('target',17),T('Finish my research proposal',isPhone?11:12,'muted')],{primaryAxisAlignItems:'CENTER',itemSpacing:8}),
    T('Draft the opening argument',isPhone?33:42,'ink',true,{width:isPhone?260:680,textAutoResize:'HEIGHT',textAlignHorizontal:'CENTER'}),
    dial,row('Primary timer controls',[B('Pause',true,isPhone?125:135),B('Finish & log',false,isPhone?100:115)],{primaryAxisAlignItems:'CENTER',itemSpacing:10}),
    T('Your time is kept. Your attention can stay here.',11,'muted',false,{width:isPhone?250:450,textAutoResize:'HEIGHT',textAlignHorizontal:'CENTER'}),
    row('Break choices',[T('Short break · 5 min',11,'muted'),T('Long break · 15 min',11,'muted')],{itemSpacing:20})
   ],{x:isPhone?20:380,y:isPhone?130:180,width:isPhone?350:680,counterAxisAlignItems:'CENTER',itemSpacing:isPhone?22:24}),
   row('Ambient and exit',[row('Ambient',[I('headphones',18),T('Sound   Quiet',11,'muted')]),T('Esc to return',11,'muted')],{x:isPhone?20:48,y:height-48,width:width-(isPhone?40:96),primaryAxisAlignItems:'SPACE_BETWEEN'})
  ]);
  screens[device+'-focus-'+theme.toLowerCase()]=focus;
 }
}
await $fig.done();
return {screens:Object.fromEntries(Object.entries(screens).map(([name,handle])=>[name,{id:handle.node.id,width:handle.node.width,height:handle.node.height}])),fonts:[...new Set($fig.query('TEXT',await figma.getNodeByIdAsync('5:2')).values(['fontName']).map(n=>n.fontName?.family).filter(Boolean))]};

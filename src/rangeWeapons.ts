// Distances in metres relative to the firing hand. Imported GLBs face +Z
// except for the original study rifle, whose transform is shared with V0.6.5.
export const arsenal=[
 {key:'1',label:'Glock 18',file:'range/g18.glb',grip:'pistol',support:[.062,-.031,-.052]},
 {key:'2',label:'M4A1',file:'range/m4.glb',pad:[0,.04,-.247],grip:'vertical',support:[.071,.076,.23]},
 {key:'3',label:'7.62',file:'study/walnut.glb',pad:[0,-.039,-.269],grip:'stock',support:[.074,.045,.198]},
 {key:'4',label:'АКМ',file:'range/akm.glb',pad:[0,.04,-.285],grip:'vertical',support:[.073,.082,.209]},
 {key:'5',label:'Lightning',file:'range/pump.glb',pad:[0,-.052,-.278],grip:'stock',support:[.069,.054,.18]}
] as const;
export const unarmed=arsenal.length;

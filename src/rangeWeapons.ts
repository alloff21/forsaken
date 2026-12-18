// Distances in metres relative to the firing hand. Imported GLBs face +Z
// except for the original study rifle, whose transform is shared with V0.6.5.
export const arsenal=[
 {key:'1',label:'Пистолет',file:'range/service.glb',grip:'pistol',support:[.062,-.031,-.052]},
 {key:'2',label:'M4A1',file:'range/m4.glb',grip:'vertical',support:[.071,.076,.239]},
 {key:'3',label:'7.62',file:'study/walnut.glb',grip:'stock',support:[.074,.045,.254]},
 {key:'4',label:'АКМ',file:'range/akm.glb',grip:'vertical',support:[.073,.082,.257]},
 {key:'5',label:'Lightning',file:'range/pump.glb',grip:'stock',support:[.069,.054,.235]}
] as const;
export const unarmed=arsenal.length;

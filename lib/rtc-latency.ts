// Optional browser hints: unsupported APIs must never prevent a call.
export function tuneReceiver(receiver:RTCRtpReceiver){
 try{if('jitterBufferTarget' in receiver)(receiver as RTCRtpReceiver&{jitterBufferTarget:number}).jitterBufferTarget=50;}catch{}
}
export async function tuneScreenSender(sender:RTCRtpSender){
 try{const parameters=sender.getParameters();if(!parameters.encodings?.length)return;for(const encoding of parameters.encodings){encoding.maxBitrate=2500000;encoding.maxFramerate=30;}parameters.degradationPreference='maintain-framerate';await sender.setParameters(parameters);}catch{}
}
export function parseScreenControl(raw:unknown):{sharing:boolean;revision:number}|null{
 if(typeof raw!=='string'||raw.length>256)return null;
 try{const value=JSON.parse(raw);if(value?.type!=='screen'||typeof value.sharing!=='boolean'||!Number.isSafeInteger(value.revision)||value.revision<1)return null;return {sharing:value.sharing,revision:value.revision};}catch{return null;}
}

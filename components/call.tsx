"use client";
import {useEffect,useRef,useState} from 'react';
import {Mic,MicOff,Video,VideoOff,ScreenShare,PhoneOff,Lock,ChevronLeft,Copy,Phone,Volume2} from 'lucide-react';
import {api,Avatar} from './ui';
import {tuneReceiver,tuneScreenSender,parseScreenControl} from '@/lib/rtc-latency';

type CallInfo={call:{caller_id:string;callee_id:string;caller_name:string;callee_name:string;mode:'audio'|'video';ended_at:string|null;accepted_at:string|null;end_reason:string|null};iceServers:RTCIceServer[];isCaller:boolean;signals:{id:number;payload:{type:'offer'|'answer'|'candidate'|'screen';sharing?:boolean;revision?:number;sdp?:string;candidate?:RTCIceCandidateInit}}[]};
const ending=(reason:string|null)=>reason==='declined'?'Call declined':reason==='missed'?'No answer':reason==='cancelled'?'Call cancelled':'Call ended';
function mediaError(e:unknown){const error=e as Error;return error.name==='NotAllowedError'?'Microphone or camera access was denied. Allow access in your browser settings, then try again.':error.name==='NotFoundError'?'No microphone or camera was found. Connect the required device and try again.':error.name==='NotReadableError'?'Your microphone or camera is in use by another application. Close it and try again.':error.message||'Unable to access your devices.';}
export default function CallScreen({id,user,onLeave,notify}:{id:string;user:{id:string;name:string};onLeave:()=>void;notify:(s:string)=>void}){
 const [info,setInfo]=useState<CallInfo|null>(null),[status,setStatus]=useState('Loading call…'),[error,setError]=useState(''),[joined,setJoined]=useState(false),[joining,setJoining]=useState(false),[muted,setMuted]=useState(false),[camera,setCamera]=useState(false),[sharing,setSharing]=useState(false),[shareBusy,setShareBusy]=useState(false),[remoteSharing,setRemoteSharing]=useState(false),[remotePresent,setRemotePresent]=useState(false),[seconds,setSeconds]=useState(0),[playbackBlocked,setPlaybackBlocked]=useState(false),[endingCall,setEndingCall]=useState(false);
 const localVideo=useRef<HTMLVideoElement>(null),remoteVideo=useRef<HTMLVideoElement>(null),pc=useRef<RTCPeerConnection|null>(null),stream=useRef<MediaStream|null>(null),screen=useRef<MediaStream|null>(null),infoRef=useRef<CallInfo|null>(null),alive=useRef(false),epoch=useRef(0),sharingRef=useRef(false),shareBusyRef=useRef(false),joiningRef=useRef(false),joinedRef=useRef(false),cursor=useRef(0),candidates=useRef<RTCIceCandidateInit[]>([]),remoteStream=useRef<MediaStream|null>(null),connectedAt=useRef<number|null>(null),control=useRef<RTCDataChannel|null>(null),localRevision=useRef(0),remoteRevision=useRef(0),pollError=useRef<string|null>(null);
 function releaseMedia(){
  epoch.current++;sharingRef.current=false;joinedRef.current=false;connectedAt.current=null;
  const peer=pc.current;pc.current=null;control.current?.close();control.current=null;remoteRevision.current=0;
  if(peer){peer.ontrack=null;peer.onicecandidate=null;peer.onconnectionstatechange=null;peer.close();}
  screen.current?.getTracks().forEach(t=>{t.onended=null;t.stop();});screen.current=null;
  stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;
  if(localVideo.current)localVideo.current.srcObject=null;
  if(remoteVideo.current)remoteVideo.current.srcObject=null;
  remoteStream.current=null;candidates.current=[];
 }
 const send=async(payload:unknown)=>{if(alive.current)await api('calls/'+id+'/signal','POST',payload);};
 function applyScreen(sharing:boolean,revision=0){if(revision?revision<=remoteRevision.current:remoteRevision.current>0)return;remoteRevision.current=revision;setRemoteSharing(sharing);}
 function bindControl(channel:RTCDataChannel,peer:RTCPeerConnection){
  if(channel.label!=='octifex-call-control'){channel.close();return;}
  control.current=channel;
  channel.onmessage=event=>{if(pc.current!==peer||!alive.current)return;const value=parseScreenControl(event.data);if(value)applyScreen(value.sharing,value.revision);};
  channel.onopen=()=>{if(pc.current===peer&&alive.current&&channel.readyState==='open'){try{channel.send(JSON.stringify({type:'screen',sharing:sharingRef.current,revision:++localRevision.current}));}catch{}}};
 }
 function publishScreen(sharing:boolean){const payload={type:'screen',sharing,revision:++localRevision.current};let direct=false;if(control.current?.readyState==='open'){try{control.current.send(JSON.stringify(payload));direct=true;}catch{}}if(direct){void send(payload).catch(()=>{});return Promise.resolve();}return send(payload);}
 async function flushCandidates(peer:RTCPeerConnection){for(const item of candidates.current)await peer.addIceCandidate(item);candidates.current=[];}
 async function playRemote(){try{await remoteVideo.current?.play();if(alive.current)setPlaybackBlocked(false);}catch{if(alive.current)setPlaybackBlocked(true);}}
 useEffect(()=>{
  alive.current=true;cursor.current=0;infoRef.current=null;let timeout:ReturnType<typeof setTimeout>|undefined,failures=0,cancelled=false;
  async function poll(){
   try{
    const data:CallInfo=await api('calls/'+id+'?after='+cursor.current);
    if(!alive.current||cancelled)return;
    infoRef.current=data;setInfo(data);failures=0;if(pollError.current){const recovered=pollError.current;setError(previous=>previous===recovered?'':previous);pollError.current=null;}
    if(data.call.ended_at){releaseMedia();setJoined(false);setSharing(false);setRemotePresent(false);setStatus(ending(data.call.end_reason));return;}
    if(!joinedRef.current&&!joiningRef.current)setStatus(data.isCaller?'Calling '+data.call.callee_name+'…':data.call.accepted_at?'Call accepted · join when ready':'Incoming '+data.call.mode+' call');
    if(joinedRef.current&&pc.current){
     if(pc.current.connectionState==='new'||pc.current.connectionState==='connecting')setStatus(data.call.accepted_at?'Connecting…':'Ringing…');
     for(const signal of data.signals){
      const peer=pc.current;if(!peer||!alive.current||cancelled)break;
      const payload=signal.payload;
      if(payload.type==='offer'&&!data.isCaller){
       await peer.setRemoteDescription({type:'offer',sdp:payload.sdp});await flushCandidates(peer);
       const answer=await peer.createAnswer();await peer.setLocalDescription(answer);await send({type:'answer',sdp:answer.sdp});
      }else if(payload.type==='answer'&&data.isCaller&&peer.signalingState==='have-local-offer'){
       await peer.setRemoteDescription({type:'answer',sdp:payload.sdp});await flushCandidates(peer);
      }else if(payload.type==='screen'){applyScreen(Boolean(payload.sharing),payload.revision??0);
      }else if(payload.type==='candidate'&&payload.candidate){
       if(peer.remoteDescription)await peer.addIceCandidate(payload.candidate);else candidates.current.push(payload.candidate);
      }
      cursor.current=Number(signal.id);
     }
    }
   }catch(e){if(!alive.current||cancelled)return;const status=(e as Error&{status?:number}).status;pollError.current=(e as Error).message;setError(pollError.current);
    if(status&&[401,403,404,410].includes(status)){releaseMedia();setJoined(false);setSharing(false);setRemotePresent(false);setStatus('Call access ended');setInfo(previous=>previous?{...previous,call:{...previous.call,ended_at:new Date().toISOString(),end_reason:'ended'}}:previous);return;}
    failures++;if(!navigator.onLine)setStatus('You are offline · reconnecting…');else if(failures>=3)setStatus('Connection to the call server interrupted…');}
   if(alive.current&&!cancelled)timeout=setTimeout(poll,failures?Math.min(5000,800+failures*800):pc.current?.connectionState==='connected'?1500:300);
  }
  void poll();const clock=setInterval(()=>{if(connectedAt.current)setSeconds(Math.floor((Date.now()-connectedAt.current)/1000));},1000);
  return()=>{cancelled=true;alive.current=false;if(timeout)clearTimeout(timeout);clearInterval(clock);releaseMedia();};
 },[id]);
 async function join(){
  const current=infoRef.current;
  if(!current||current.call.ended_at||joiningRef.current||joinedRef.current)return;
  joiningRef.current=true;setJoining(true);setError('');setStatus('Requesting microphone'+(current.call.mode==='video'?' and camera':''));
  const attempt=epoch.current;
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera and microphone require HTTPS or localhost.');
   const media=await navigator.mediaDevices.getUserMedia({audio:true,video:current.call.mode==='video'});
   if(!alive.current||attempt!==epoch.current){media.getTracks().forEach(t=>t.stop());return;}
   stream.current=media;if(localVideo.current)localVideo.current.srcObject=media;
   await api('calls/'+id+'/join','POST',{});
   if(!alive.current||attempt!==epoch.current){releaseMedia();return;}
   const peer=new RTCPeerConnection({iceServers:current.iceServers});pc.current=peer;
   peer.ondatachannel=e=>bindControl(e.channel,peer);
   if(current.isCaller)bindControl(peer.createDataChannel('octifex-call-control',{ordered:true}),peer);
   for(const track of media.getTracks())peer.addTrack(track,media);
   // Negotiate a video slot even in voice calls so either participant can share without renegotiation.
   if(current.call.mode==='audio')peer.addTransceiver('video',{direction:'sendrecv'});
   remoteStream.current=new MediaStream();if(remoteVideo.current)remoteVideo.current.srcObject=remoteStream.current;
   peer.ontrack=e=>{
    if(pc.current!==peer)return;
    tuneReceiver(e.receiver);
    if(e.streams[0])remoteStream.current=e.streams[0];else remoteStream.current?.addTrack(e.track);
    if(remoteVideo.current)remoteVideo.current.srcObject=remoteStream.current;
    setRemotePresent(true);void playRemote();
   };
   peer.onicecandidate=e=>{if(e.candidate&&pc.current===peer)send({type:'candidate',candidate:e.candidate.toJSON()}).catch(e=>{if(alive.current)setError(e.message);});};
   peer.onconnectionstatechange=()=>{
    if(!alive.current||pc.current!==peer)return;
    if(peer.connectionState==='connected'){setStatus('Connected · private, not recorded');setError('');connectedAt.current??=Date.now();void playRemote();}
    else if(peer.connectionState==='failed'){setStatus('Connection failed');setError('Unable to connect media. Check your network. A configured TURN relay is required on restrictive networks. End this call and try again.');}
    else if(peer.connectionState==='disconnected')setStatus('Connection interrupted…');
   };
   setMuted(false);setCamera(current.call.mode==='video');setJoined(true);joinedRef.current=true;setStatus(current.isCaller?'Ringing…':'Connecting…');
   if(current.isCaller){const offer=await peer.createOffer();await peer.setLocalDescription(offer);await send({type:'offer',sdp:offer.sdp});}
  }catch(e){if(alive.current){setError(mediaError(e));setStatus('Could not join · try again');setJoined(false);setRemotePresent(false);setRemoteSharing(false);}releaseMedia();}
  finally{joiningRef.current=false;if(alive.current)setJoining(false);}
 }
 async function end(){
  if(endingCall)return;setEndingCall(true);releaseMedia();setJoined(false);setSharing(false);setRemotePresent(false);
  try{await api('calls/'+id,'PATCH',{});onLeave();}catch(e){setError((e as Error).message);setStatus('Media stopped · retry End call');}finally{if(alive.current)setEndingCall(false);}
 }
 async function stopShare(){
  if(!sharingRef.current&&!screen.current)return;
  sharingRef.current=false;
  const peer=pc.current,media=screen.current;screen.current=null;
  const sender=peer?.getTransceivers().find(t=>t.receiver.track.kind==='video')?.sender;
  try{if(sender&&peer?.signalingState!=='closed')await sender.replaceTrack(stream.current?.getVideoTracks()[0]??null);}
  finally{media?.getTracks().forEach(t=>{t.onended=null;t.stop();});if(localVideo.current)localVideo.current.srcObject=stream.current;if(alive.current)setSharing(false);}
  await publishScreen(false);
 }
 async function share(){
  if(shareBusyRef.current)return;
  shareBusyRef.current=true;setShareBusy(true);setError('');
  let captured:MediaStream|null=null;
  try{
   if(sharingRef.current){await stopShare();return;}
   const peer=pc.current;if(!peer)return;
   if(!navigator.mediaDevices?.getDisplayMedia)throw Error('Screen sharing requires a supported desktop browser on HTTPS.');
   const attempt=epoch.current;
   captured=await navigator.mediaDevices.getDisplayMedia({video:{width:{ideal:1280,max:1920},height:{ideal:720,max:1080},frameRate:{ideal:30,max:30}},audio:false});
   if(!alive.current||pc.current!==peer||attempt!==epoch.current){captured.getTracks().forEach(t=>t.stop());return;}
   const track=captured.getVideoTracks()[0],sender=peer.getTransceivers().find(t=>t.receiver.track.kind==='video')?.sender;
   if(!track||!sender)throw Error('Please end and rejoin the call to enable screen sharing.');
   track.contentHint='motion';
   await tuneScreenSender(sender);
   await sender.replaceTrack(track);screen.current=captured;sharingRef.current=true;setSharing(true);
   if(localVideo.current)localVideo.current.srcObject=captured;
   track.onended=()=>{void stopShare().catch(e=>{if(alive.current)setError(e.message);});};
   await publishScreen(true);
  }catch(e){
   if(captured){captured.getTracks().forEach(t=>t.stop());if(sharingRef.current)await stopShare().catch(()=>{});}
   if(alive.current&&(e as Error).name!=='NotAllowedError')setError((e as Error).message);
  }finally{shareBusyRef.current=false;if(alive.current)setShareBusy(false);}
 }
 const name=info?(info.isCaller?info.call.callee_name:info.call.caller_name):'Call participant',ended=Boolean(info?.call.ended_at);
 return <div className="call-page">
  <div className="call-header"><button className="call-icon" aria-label="Leave call" onClick={ended?onLeave:end} disabled={endingCall}><ChevronLeft/></button><div><h2>{info?.call.mode==='audio'?'Private audio call':'Private video call'}</h2><p aria-live="polite">{String(Math.floor(seconds/60)).padStart(2,'0')}:{String(seconds%60).padStart(2,'0')} · {status}</p></div><span className="encryption"><Lock size={15}/>{status.startsWith('Connected')?'Encrypted':'Private room'}</span></div>
  <div className="video-stage">
   <video ref={remoteVideo} autoPlay playsInline className={remotePresent&&(info?.call.mode==='video'||remoteSharing)?'remote-video':'remote-video hidden-video'}/>
   {(!remotePresent||info?.call.mode==='audio'&&!remoteSharing)&&<div className="call-person"><Avatar name={name}/><h2>{name}</h2><p>{ended?status:joined?(status.startsWith('Connected')?'Connected':'Waiting for the other participant'):info?.isCaller?'Your contact is being notified':'Join when you’re ready'}</p></div>}
   {joined&&remotePresent&&remoteSharing&&<span className="screen-share-label">{name} is sharing their screen</span>}{sharing&&<span className="screen-share-local">You are sharing your screen</span>}<div className="self-view"><video ref={localVideo} autoPlay playsInline muted style={{display:joined&&(camera||sharing)?'block':'none'}}/>{(!joined||!camera&&!sharing)&&<span>You</span>}</div>
   {!joined&&<div className="join-controls"><button className="primary" onClick={ended?onLeave:join} disabled={!info||joining}>{ended?'Back to workspace':joining?'Connecting devices…':info?.call.mode==='audio'?<><Phone size={19}/>Join audio call</>:<><Video size={19}/>Join video call</>}</button>{!ended&&<p>Joining asks for your microphone{info?.call.mode==='video'?' and camera':''} permission.</p>}</div>}
  </div>
  {playbackBlocked&&joined&&<button className="primary" onClick={playRemote}><Volume2 size={18}/>Enable call audio</button>}
  {error&&<div className="call-error" role="alert">{error}</div>}
  <div className="call-notice"><Lock size={17}/><p>Private audio and video. This call is not recorded. Only you and the invited contact can join.</p><button className="call-icon" aria-label="Copy room link" onClick={async()=>{try{await navigator.clipboard.writeText(window.location.href);notify('Room link copied');}catch{setError('Copy the room URL from your address bar.');}}}><Copy size={18}/></button></div>
  <div className="call-controls">
   <button className={'call-icon '+(muted?'off':'')} disabled={!joined} aria-label={muted?'Unmute microphone':'Mute microphone'} onClick={()=>{stream.current?.getAudioTracks().forEach(t=>t.enabled=muted);setMuted(!muted);}}>{muted?<MicOff/>:<Mic/>}</button>
   <button className="call-icon" disabled={!joined||info?.call.mode==='audio'||sharing} aria-label={camera?'Turn camera off':'Turn camera on'} onClick={()=>{stream.current?.getVideoTracks().forEach(t=>t.enabled=!camera);setCamera(!camera);}}>{camera?<Video/>:<VideoOff/>}</button>
   <button className={'call-icon '+(sharing?'off':'')} disabled={!joined||shareBusy} aria-busy={shareBusy} title={sharing?'Stop sharing screen':'Share a screen, window or browser tab'} aria-label={sharing?'Stop sharing screen':'Share screen'} onClick={share}><ScreenShare/><span className="screen-share-button-label">{sharing?'Stop sharing':'Share screen'}</span></button>
   <button className="call-icon hangup" aria-label="End call" disabled={endingCall} onClick={ended?onLeave:end}><PhoneOff/></button>
  </div><small className="call-footnote">Signed in as {user.name}</small>
 </div>;
}

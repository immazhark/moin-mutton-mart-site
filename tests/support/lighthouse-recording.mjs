// With Cross-Origin-Opener-Policy, Chrome loads the page in a new process. Sometimes the
// recorder attaches to it too late and the trace has no navigationStart (NO_NAVSTART). No metric
// exists in that case, so only that error is recorded again. A completed measurement never is.
export function recordOnce({run,errorCode,onRetry,attempts=3}){
  for(let attempt=1;;attempt++){
    try{return run();}
    catch(error){
      const code=errorCode();
      if(code!=='NO_NAVSTART'||attempt===attempts)throw error;
      onRetry({attempt,code});
    }
  }
}

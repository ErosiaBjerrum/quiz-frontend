let loading;

export function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const timer = setTimeout(failed, 10_000);
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      if (!window.google?.accounts?.id) return failed();
      clearTimeout(timer);
      resolve(window.google.accounts.id);
    };
    script.onerror = failed;
    document.head.append(script);

    function failed() {
      clearTimeout(timer);
      script.remove();
      loading = undefined;
      reject(new Error("Google Identity Services is unavailable"));
    }
  });
  return loading;
}

export const getToken=()=>sessionStorage.getItem('openmic-token')||localStorage.getItem('openmic-token');
export function clearToken(){sessionStorage.removeItem('openmic-token');localStorage.removeItem('openmic-token');}
export function saveToken(token,remember){clearToken();(remember?localStorage:sessionStorage).setItem('openmic-token',token);}

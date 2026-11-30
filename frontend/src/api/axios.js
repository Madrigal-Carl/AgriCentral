import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true,
    timeout: 15000,
});

// The server refuses everything until the current terms are accepted; stores/auth.store.js then shows them.
export const TERMS_REQUIRED_EVENT = "agricentral:terms-required";
api.interceptors.response.use(undefined, (error) => {
    if (error.response?.status === 403 && error.response.data?.code === "TERMS_REQUIRED") {
        window.dispatchEvent(new Event(TERMS_REQUIRED_EVENT));
    }
    return Promise.reject(error);
});

export default api;

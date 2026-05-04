import { toast } from 'sonner';

export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
    try {
        const response = await fetch(url, options);
        
        if (!response.ok) {
            const errorText = await response.text();
            let errorMessage = `HTTP Error ${response.status}`;
            try {
                const errorJson = JSON.parse(errorText);
                errorMessage = errorJson.message || errorMessage;
            } catch {
                // If it's HTML or plain text, just use it or the status code
                if (errorText.includes('<!DOCTYPE html>')) {
                   errorMessage = `Server Error (${response.status}): The server returned an invalid response.`;
                } else {
                   errorMessage = errorText || errorMessage;
                }
            }
            throw new Error(errorMessage);
        }

        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            const text = await response.text();
            if (text.includes('<!DOCTYPE html>')) {
                throw new Error(`Server returned HTML instead of JSON for ${url}`);
            }
            throw new Error(`Unexpected response type: ${contentType}`);
        }

        const data = await response.json();
        
        if (data && typeof data === 'object' && 'success' in data && data.success === false) {
            throw new Error(data.message || 'API request failed');
        }

        return data as T;
    } catch (error: any) {
        console.error(`API Error [${url}]:`, error);
        
        // Handle common network errors
        if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
            toast.error('网络连接失败 (NETWORK_OFFLINE)', {
                description: '请检查您的网络连接或服务器状态。'
            });
        } else {
            toast.error('请求失败 (REQUEST_ERROR)', {
                description: error.message
            });
        }
        
        throw error;
    }
}

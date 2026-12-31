/**
 * Resend 邮件服务客户端封装 (仅限服务端 API 加载)
 * 严禁向客户端暴露任何敏感 API 密钥
 */

export function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    return {
      emails: {
        send: async ({ from, to, subject, html, text }) => {
          return { id: `mock_${Date.now()}` }
        }
      }
    }
  }

  // 原生 fetch 实现的轻量 Resend 客户端 (零外部 npm 依赖，100% 打包安全)
  return {
    emails: {
      send: async ({ from, to, subject, html, text }) => {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ from, to, subject, html, text })
        })
        if (!response.ok) {
          const errBody = await response.text()
          throw new Error(`Resend API Error ${response.status}: ${errBody}`)
        }
        return await response.json()
      }
    }
  }
}

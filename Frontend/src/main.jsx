import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { CopilotKit } from "@copilotkit/react-core"
import "@copilotkit/react-ui/styles.css"

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CopilotKit publicApiKey="ck_pub_f1198906f4d3d16e276f9e883b662e05">
      <App />
    </CopilotKit>
  </StrictMode>,
)

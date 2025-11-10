import { Link } from 'react-router-dom'
import './LandingPage.css'

function LandingPage() {
  return (
    <section className="landing">
      <div className="landing-inner">
        <h1 className="landing-title">GenAI Banking Assistant</h1>
        <p className="landing-subtitle">Smart Banking Meets AI Intelligence</p>
        <Link className="cta" to="/signup">Get Started</Link>
      </div>
    </section>
  )
}

export default LandingPage



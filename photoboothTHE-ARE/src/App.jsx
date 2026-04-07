import { useState } from 'react'
import './App.css'
import photoexample from './assets/photoexample.png'
import "tailwindcss";
import Photobooth from './components/Photobooth';

function App() {
  const [count, setCount] = useState(0)
  const [inBooth, setInBooth] = useState(false);




  // Imágenes de ejemplo para simular los "featured strips"


  if (inBooth) {
    return (
      <Photobooth/>
    );
  }

  return (
    <div className="landing-container">
      {/* Cabecera de la cabina */}
      <div className="booth-sign">
        <h1>PHOTOBOOTH</h1>
      </div>

      {/* Cuerpo principal de la cabina */}
      <div className="booth-body">
        
        {/* Lado Izquierdo: Pantalla de fotos destacadas */}
        <div className="booth-left">
          <div className="screen-container">
            <div className="strips-grid">
             <img src={photoexample} alt="Foto de prueba" /> 
             <img src={photoexample} alt="Foto de prueba" /> 
             <img src={photoexample} alt="Foto de prueba" /> 
             <img src={photoexample} alt="Foto de prueba" /> 
            </div>
          </div>
          <div className="featured-text ">
            <span>⤴</span>
            <p>featured<br/>strips</p>
          </div>
          
          <div className="coin-slot">
            <div className="slot-top"></div>
            <div className="slot-bottom"></div>
          </div>
          
          <div className="credits">
            made by @tuempresa 
          </div>
        </div>

        {/* Lado Derecho: Cortina y botón de entrada */}
        <div className="booth-right">
          <button className="enter-btn" onClick={() => setInBooth(true)}>
            enter →
          </button>
          
          <div className="stool">
            <div className="stool-top"></div>
            <div className="stool-leg"></div>
            <div className="stool-base"></div>
          </div>
        </div>
      </div>

      {/* Footer con enlaces */}
      <footer className="landing-footer">
        <a href="#">Privacy Policy</a>
        <a href="#">FAQ</a>
        <a href="#">About Me</a>
        <a href="#">Contact Me</a>
      </footer>
    </div>
  )
   
  
}

export default App

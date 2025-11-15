import React, { useState, useEffect } from "react";
import SplashScreen from "./components/SplashScreen/splashScreen";
import Intro from "./components/Intro/Intro";
import GridPage from "./components/GridPage/GridPage";

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [showIntro, setShowIntro] = useState(false);
  const [showGridPage, setShowGridPage] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
      setShowIntro(true);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  const handleStart = () => {
    setShowIntro(false);
    setShowGridPage(true);
  };

  return (
    <div className="App">
      {showSplash && <SplashScreen />}
      {showIntro && <Intro onStart={handleStart} />}
      {showGridPage && <GridPage />}
    </div>
  );
}

export default App;

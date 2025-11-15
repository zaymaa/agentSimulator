import React from "react";
import "./splashScreen.css";
import robotIcon from "../../assets/robot.png";

const SplashScreen = () => {
  return (
    <div className="splash-container">
      <img src={robotIcon} alt="Robot Icon" className="robot-icon" />
      <h1 className="splash-title">Ajan Simulatorüne Hoşgeldiniz!</h1>
      <div className="loader"></div> {/* Yüklenme göstergesi */}
    </div>
  );
};

export default SplashScreen;

import React from "react";
import "./Intro.css";
import robotIcon from "../../assets/robot1.png";

const Intro = ({ onStart }) => {
    return (
        <div className="intro-container">
            <div className="background-decoration">
                <div className="circle circle-1"></div>
                <div className="circle circle-2"></div>
                <div className="circle circle-3"></div>
            </div>

            <div className="robot-section">
                <div className="robot-wrapper">
                    <img src={robotIcon} alt="Robot" className="robot-icon" />
                    <div className="glow-effect"></div>
                </div>
                <div className="speech-bubble">
                    <span className="speech-icon">💡</span>
                    <p>Merhaba! Sana ajan tiplerini tanıtacağım. Simulator deneyimi için lütfen “Başlayalım” butonuna basarak devam edin.</p>
                </div>
            </div>

            <div className="agents-section">
                <div className="agent-bubble" style={{ animationDelay: '0.1s' }}>
                    <div className="agent-icon">🤖</div>
                    <h3>Refleks Ajan</h3>
                    <p>Ortamdan aldığı mevcut algılara göre doğrudan tepki verir. Karmaşık karar mekanizmalarına gerek yoktur.</p>
                </div>
                <div className="agent-bubble" style={{ animationDelay: '0.2s' }}>
                    <div className="agent-icon">🤖</div>
                    <h3>Model Tabanlı Ajan</h3>
                    <p>Geçmiş durumları ve ortam bilgisini hafızasında tutar, gelecekteki durumları tahmin ederek karar verir.</p>
                </div>
                <div className="agent-bubble" style={{ animationDelay: '0.3s' }}>
                    <div className="agent-icon">🤖</div>
                    <h3>Hedef Tabanlı Ajan</h3>
                    <p>Belirlenen hedeflere ulaşmak için seçenekleri değerlendirir ve en uygun eylem planını uygular.</p>
                </div>
                <div className="agent-bubble" style={{ animationDelay: '0.4s' }}>
                    <div className="agent-icon">🤖</div>
                    <h3>Fayda Tabanlı Ajan</h3>
                    <p>Her olası eylemin sonucunu değerlendirir ve maksimum fayda sağlayacak olanı seçer.</p>
                </div>
            </div>


            <button className="start-btn" onClick={onStart}>
                <span>Başlayalım</span>
                <span className="btn-arrow">→</span>
            </button>
        </div>
    );
};

export default Intro;

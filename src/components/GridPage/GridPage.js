import React, { useState, useEffect, useRef } from "react";
import "./GridPage.css";

const GridPage = () => {
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [grid, setGrid] = useState([]);
  const [initialDirtyPattern, setInitialDirtyPattern] = useState([]); // İlk kir modelini sakla
  const [agentPosition, setAgentPosition] = useState({ row: 0, col: 0 });
  const [performance, setPerformance] = useState({
    moves: 0,
    cleaned: 0,
    energy: 0,
    efficiency: 0,
    dirtyCells: 0,
    totalCells: 36
  });
  const gridSize = 6;
  const simulationRef = useRef(null);
  const visitedCellsRef = useRef(new Set());
  const agentMemoryRef = useRef({});
  const gridRef = useRef([]);

  // Grid'i başlat - rastgele kirli kareler
  useEffect(() => {
    initializeGrid();
  }, []);

  // Yeni kir modeli oluştur
  const createNewDirtyPattern = () => {
    const newGrid = [];
    let dirtyCount = 0;
    for (let i = 0; i < gridSize; i++) {
      const row = [];
      for (let j = 0; j < gridSize; j++) {
        // %30 ihtimalle kirli
        const isDirty = Math.random() < 0.3;
        if (isDirty) dirtyCount++;
        row.push({
          isDirty: isDirty,
          isCleaned: false,
        });
      }
      newGrid.push(row);
    }
    // İlk kir modelini sakla
    setInitialDirtyPattern(newGrid.map(row => row.map(cell => ({ ...cell }))));
    return { grid: newGrid, dirtyCount };
  };

  // Grid'i ilk kir modeline geri döndür
  const resetGridToInitial = () => {
    // Eğer pattern yoksa, mevcut grid'den pattern oluştur (ilk yükleme durumu)
    if (initialDirtyPattern.length === 0) {
      // Mevcut grid'den kirli karelerin konumlarını al
      const currentPattern = grid.map(row =>
        row.map(cell => ({
          isDirty: cell.isDirty || cell.isCleaned, // Temizlenmiş kareler de aslında kirliydi
          isCleaned: false
        }))
      );
      setInitialDirtyPattern(currentPattern.map(row => row.map(cell => ({ ...cell }))));

      // Grid'i resetle
      const resetGrid = currentPattern.map(row =>
        row.map(cell => ({
          isDirty: cell.isDirty,
          isCleaned: false
        }))
      );

      const dirtyCount = resetGrid.flat().filter(cell => cell.isDirty).length;

      setGrid(resetGrid);
      gridRef.current = resetGrid;
      setAgentPosition({ row: 0, col: 0 });
      setIsRunning(false);
      visitedCellsRef.current = new Set();
      agentMemoryRef.current = {};
      setPerformance({
        moves: 0,
        cleaned: 0,
        energy: 0,
        efficiency: 0,
        dirtyCells: dirtyCount,
        totalCells: gridSize * gridSize
      });
      return;
    }

    // İlk kir modelini kullanarak grid'i oluştur
    const resetGrid = initialDirtyPattern.map(row =>
      row.map(cell => ({
        isDirty: cell.isDirty,
        isCleaned: false
      }))
    );

    const dirtyCount = resetGrid.flat().filter(cell => cell.isDirty).length;

    setGrid(resetGrid);
    gridRef.current = resetGrid;
    setAgentPosition({ row: 0, col: 0 });
    setIsRunning(false);
    visitedCellsRef.current = new Set();
    agentMemoryRef.current = {};
    setPerformance({
      moves: 0,
      cleaned: 0,
      energy: 0,
      efficiency: 0,
      dirtyCells: dirtyCount,
      totalCells: gridSize * gridSize
    });
  };

  // İlk yükleme için grid oluştur
  const initializeGrid = () => {
    // Eğer çalışan bir simulation varsa durdur
    if (simulationRef.current) {
      clearTimeout(simulationRef.current);
      simulationRef.current = null;
    }

    const { grid: newGrid, dirtyCount } = createNewDirtyPattern();
    setGrid(newGrid);
    gridRef.current = newGrid;
    setAgentPosition({ row: 0, col: 0 });
    setIsRunning(false);
    visitedCellsRef.current = new Set();
    agentMemoryRef.current = {};
    setPerformance({
      moves: 0,
      cleaned: 0,
      energy: 0,
      efficiency: 0,
      dirtyCells: dirtyCount,
      totalCells: gridSize * gridSize
    });
  };

  const handleAgentSelect = (agentType) => {
    // Eğer simulation çalışıyorsa durdur
    if (simulationRef.current) {
      clearTimeout(simulationRef.current);
      simulationRef.current = null;
    }

    // Simulation'ı durdur
    setIsRunning(false);

    // Agent değiştiğinde grid'i ilk kir modeline geri döndür
    setSelectedAgent(agentType);
    resetGridToInitial();
  };

  const handleStart = () => {
    if (!selectedAgent) {
      alert("Lütfen önce bir ajan seçin!");
      return;
    }
    if (isRunning) return;

    // Agent pozisyonunu başlangıçta (0,0) olarak ayarla
    setAgentPosition({ row: 0, col: 0 });

    setIsRunning(true);
    startSimulation();
  };

  // Agent algoritmaları
  const getNextPosition = (currentRow, currentCol, currentGrid, agentType) => {
    const key = `${currentRow}-${currentCol}`;
    visitedCellsRef.current.add(key);

    switch (agentType) {
      case "reflex":
        return getReflexNextPosition(currentRow, currentCol);
      case "model":
        return getModelBasedNextPosition(currentRow, currentCol, currentGrid);
      case "goal":
        return getGoalBasedNextPosition(currentRow, currentCol, currentGrid);
      case "utility":
        return getUtilityBasedNextPosition(currentRow, currentCol, currentGrid);
      default:
        return { row: currentRow, col: currentCol };
    }
  };

  // Reflex Agent: Basit zigzag pattern
  const getReflexNextPosition = (row, col) => {
    if (row % 2 === 0) {
      if (col < gridSize - 1) return { row, col: col + 1 };
      if (row < gridSize - 1) return { row: row + 1, col };
    } else {
      if (col > 0) return { row, col: col - 1 };
      if (row < gridSize - 1) return { row: row + 1, col };
    }
    return { row, col };
  };

  // Model-based Agent: Geçmiş durumları hatırlar, daha akıllı hareket
  const getModelBasedNextPosition = (row, col, grid) => {
    // Eğer mevcut kare kirliyse, temizle (hareket etme)
    if (grid[row][col].isDirty) {
      return { row, col };
    }

    // Komşu kareleri kontrol et (öncelik: kirli kareler)
    const neighbors = [
      { row: row - 1, col }, // üst
      { row: row + 1, col }, // alt
      { row, col: col - 1 }, // sol
      { row, col: col + 1 }  // sağ
    ].filter(n => n.row >= 0 && n.row < gridSize && n.col >= 0 && n.col < gridSize);

    // Kirli komşu varsa oraya git
    for (const neighbor of neighbors) {
      if (grid[neighbor.row][neighbor.col].isDirty) {
        return neighbor;
      }
    }

    // Ziyaret edilmemiş komşu varsa oraya git
    for (const neighbor of neighbors) {
      const key = `${neighbor.row}-${neighbor.col}`;
      if (!visitedCellsRef.current.has(key)) {
        return neighbor;
      }
    }

    // Fallback: zigzag pattern
    return getReflexNextPosition(row, col);
  };

  // Goal-based Agent: En yakın kirli kareye gider
  const getGoalBasedNextPosition = (row, col, grid) => {
    // Eğer mevcut kare kirliyse, temizle
    if (grid[row][col].isDirty) {
      return { row, col };
    }

    // Tüm kirli kareleri bul
    const dirtyCells = [];
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        if (grid[r][c].isDirty) {
          const distance = Math.abs(r - row) + Math.abs(c - col);
          dirtyCells.push({ row: r, col: c, distance });
        }
      }
    }

    if (dirtyCells.length === 0) {
      return getReflexNextPosition(row, col);
    }

    // En yakın kirli kareyi bul
    dirtyCells.sort((a, b) => a.distance - b.distance);
    const target = dirtyCells[0];

    // Hedefe doğru bir adım at
    if (target.row > row) return { row: row + 1, col };
    if (target.row < row) return { row: row - 1, col };
    if (target.col > col) return { row, col: col + 1 };
    if (target.col < col) return { row, col: col - 1 };

    return { row, col };
  };

  // Utility-based Agent: Her hareketin utility'sini hesaplar
  const getUtilityBasedNextPosition = (row, col, grid) => {
    // Eğer mevcut kare kirliyse, temizle (hareket etme)
    if (grid[row][col].isDirty) {
      return { row, col };
    }

    const neighbors = [
      { row: row - 1, col, dir: "up" },
      { row: row + 1, col, dir: "down" },
      { row, col: col - 1, dir: "left" },
      { row, col: col + 1, dir: "right" }
    ].filter(n => n.row >= 0 && n.row < gridSize && n.col >= 0 && n.col < gridSize);

    // Eğer komşu yoksa, mevcut pozisyonda kal
    if (neighbors.length === 0) {
      return { row, col };
    }

    let bestMove = null;
    let maxUtility = -Infinity;

    for (const neighbor of neighbors) {
      let utility = 0;
      const cell = grid[neighbor.row][neighbor.col];
      const key = `${neighbor.row}-${neighbor.col}`;

      // Kirli kare: yüksek utility
      if (cell.isDirty) utility += 50;

      // Ziyaret edilmemiş: orta utility
      if (!visitedCellsRef.current.has(key)) utility += 10;

      // Komşu kirli kare sayısı: ek utility
      const neighborDirty = [
        { r: neighbor.row - 1, c: neighbor.col },
        { r: neighbor.row + 1, c: neighbor.col },
        { r: neighbor.row, c: neighbor.col - 1 },
        { r: neighbor.row, c: neighbor.col + 1 }
      ].filter(n => n.r >= 0 && n.r < gridSize && n.c >= 0 && n.c < gridSize)
        .filter(n => grid[n.r][n.c].isDirty).length;

      utility += neighborDirty * 5;

      // Mesafe cezası (merkeze yakın olmak daha iyi) - çok küçük bir ceza
      const centerDist = Math.abs(neighbor.row - gridSize / 2) + Math.abs(neighbor.col - gridSize / 2);
      utility -= centerDist * 0.1; // Cezayı azalttık

      if (utility > maxUtility) {
        maxUtility = utility;
        bestMove = { row: neighbor.row, col: neighbor.col };
      }
    }

    // Eğer hiçbir komşu seçilmediyse (tüm utility'ler negatif), ziyaret edilmemiş bir komşuya git
    if (!bestMove || maxUtility < 0) {
      for (const neighbor of neighbors) {
        const key = `${neighbor.row}-${neighbor.col}`;
        if (!visitedCellsRef.current.has(key)) {
          return neighbor;
        }
      }
      // Tüm komşular ziyaret edilmişse, ilk komşuya git
      if (neighbors.length > 0) {
        return neighbors[0];
      }
    }

    return bestMove || { row, col };
  };

  const startSimulation = () => {
    // Grid'den dirty cell sayısını ref'ten al (sync)
    const initialDirtyCells = gridRef.current.flat().filter(cell => cell.isDirty).length;

    // Performance'ı başlangıç değerleriyle resetle
    setPerformance(prev => ({
      moves: 0,
      cleaned: 0,
      energy: 0,
      efficiency: 0,
      dirtyCells: initialDirtyCells || prev.dirtyCells,
      totalCells: prev.totalCells
    }));

    // Visited cells'i resetle
    visitedCellsRef.current = new Set();
    agentMemoryRef.current = {};

    let currentRow = 0;
    let currentCol = 0;
    let shouldContinue = true;
    let moves = 0;
    let cleaned = 0;
    let energy = 0;
    const maxMoves = 20; // Maksimum hareket limiti

    const moveAgent = () => {
      if (!shouldContinue || moves >= maxMoves) {
        setIsRunning(false);
        simulationRef.current = null;
        // Simulation bittiğinde visited cells'i temizle (bir sonraki çalıştırma için)
        visitedCellsRef.current = new Set();
        return;
      }

      // Mevcut grid'i al
      setGrid((prevGrid) => {
        const currentGrid = prevGrid.map(row => [...row]);
        const currentCell = currentGrid[currentRow][currentCol];

        // Agent pozisyonunu önce güncelle (görsel olarak görünsün)
        setAgentPosition({ row: currentRow, col: currentCol });

        // Eğer kare kirliyse temizle
        if (currentCell.isDirty) {
          currentCell.isDirty = false;
          currentCell.isCleaned = true;
          cleaned++;
          energy += 2; // Temizleme enerjisi
        }

        // Tüm kirli kareler temizlendi mi kontrol et
        const remainingDirty = currentGrid.flat().filter(cell => cell.isDirty).length;
        if (remainingDirty === 0 && cleaned > 0) {
          // Tüm kirli kareler temizlendi, simulation'ı durdur
          setIsRunning(false);
          simulationRef.current = null;
          visitedCellsRef.current = new Set();

          // Final performans metriklerini güncelle
          const efficiency = initialDirtyCells > 0 ? (cleaned / initialDirtyCells) * 100 : 0;
          setPerformance(prev => ({
            moves,
            cleaned,
            energy,
            efficiency: Math.min(100, efficiency),
            dirtyCells: initialDirtyCells || prev.dirtyCells,
            totalCells: prev.totalCells
          }));

          gridRef.current = currentGrid;
          return currentGrid;
        }

        // Sonraki pozisyonu hesapla
        const nextPos = getNextPosition(currentRow, currentCol, currentGrid, selectedAgent);

        // Eğer pozisyon değiştiyse enerji harca
        if (nextPos.row !== currentRow || nextPos.col !== currentCol) {
          energy += 1; // Hareket enerjisi
          moves++;
        }

        currentRow = nextPos.row;
        currentCol = nextPos.col;

        // Performans metriklerini güncelle
        const efficiency = initialDirtyCells > 0 ? (cleaned / initialDirtyCells) * 100 : 0;

        setPerformance(prev => ({
          moves,
          cleaned,
          energy,
          efficiency: Math.min(100, efficiency),
          dirtyCells: initialDirtyCells || prev.dirtyCells,
          totalCells: prev.totalCells
        }));

        // Grid ref'ini de güncelle
        gridRef.current = currentGrid;
        return currentGrid;
      });

      // Devam et (sadece simulation hala çalışıyorsa)
      if (shouldContinue) {
        simulationRef.current = setTimeout(moveAgent, 300);
      } else {
        setIsRunning(false);
        simulationRef.current = null;
      }
    };

    // İlk hareketi başlat
    moveAgent();

    // Cleanup function için referans
    return () => {
      shouldContinue = false;
      if (simulationRef.current) {
        clearTimeout(simulationRef.current);
        simulationRef.current = null;
      }
    };
  };

  const handleChangeDirtyPattern = () => {
    // Eğer simulation çalışıyorsa durdur
    if (simulationRef.current) {
      clearTimeout(simulationRef.current);
      simulationRef.current = null;
    }
    setIsRunning(false);

    // Tüm state'leri temizle
    visitedCellsRef.current = new Set();
    agentMemoryRef.current = {};

    // Yeni kir modeli oluştur
    const { grid: newGrid, dirtyCount } = createNewDirtyPattern();
    setGrid(newGrid);
    gridRef.current = newGrid;

    // Agent pozisyonunu başlangıca al
    setAgentPosition({ row: 0, col: 0 });

    // Performance'ı sıfırla
    setPerformance({
      moves: 0,
      cleaned: 0,
      energy: 0,
      efficiency: 0,
      dirtyCells: dirtyCount,
      totalCells: gridSize * gridSize
    });
  };

  // Component unmount olduğunda cleanup
  useEffect(() => {
    return () => {
      if (simulationRef.current) {
        clearTimeout(simulationRef.current);
      }
    };
  }, []);

  return (
    <div className="grid-page-container">
      <div className="grid-page-header">
        <h1 className="page-title">Ajan Performans Karşılaştırması Simülasyonu</h1>
        <div className="agent-selection">
          <button
            className={`agent-btn ${selectedAgent === "reflex" ? "selected" : ""}`}
            onClick={() => handleAgentSelect("reflex")}
            disabled={isRunning}
          >
            <span className="agent-btn-icon">🤖</span>
            <span>Reflex Ajan</span>
          </button>
          <button
            className={`agent-btn ${selectedAgent === "model" ? "selected" : ""}`}
            onClick={() => handleAgentSelect("model")}
            disabled={isRunning}
          >
            <span className="agent-btn-icon">🤖</span>
            <span>Model Tabanlı</span>
          </button>
          <button
            className={`agent-btn ${selectedAgent === "goal" ? "selected" : ""}`}
            onClick={() => handleAgentSelect("goal")}
            disabled={isRunning}
          >
            <span className="agent-btn-icon">🤖</span>
            <span>Hedef Tabanlı</span>
          </button>
          <button
            className={`agent-btn ${selectedAgent === "utility" ? "selected" : ""}`}
            onClick={() => handleAgentSelect("utility")}
            disabled={isRunning}
          >
            <span className="agent-btn-icon">🤖</span>
            <span>Fayda Tabanlı</span>
          </button>
        </div>
      </div>

      <div className="main-content">
        <div className="grid-section">
          <div className="grid-container">
            <div className="grid-wrapper">
              {grid.map((row, rowIndex) =>
                row.map((cell, colIndex) => {
                  const isAgentHere =
                    agentPosition.row === rowIndex &&
                    agentPosition.col === colIndex;
                  return (
                    <div
                      key={`${rowIndex}-${colIndex}`}
                      className={`grid-cell ${cell.isDirty ? "dirty" : cell.isCleaned ? "cleaned" : "clean"
                        } ${isAgentHere ? "has-agent" : ""}`}
                    >
                      {isAgentHere && (
                        <div className="agent-visual">🤖</div>
                      )}
                      {cell.isDirty && !isAgentHere && (
                        <div className="dirty-mark">🧹</div>
                      )}
                      {cell.isCleaned && !isAgentHere && (
                        <div className="cleaned-mark">✨</div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="grid-controls">
            <button
              className="start-btn"
              onClick={handleStart}
              disabled={isRunning || !selectedAgent}
            >
              {isRunning ? "Çalışıyor..." : "Simülasyonu Başlat"}
            </button>
            <button
              className="reset-btn"
              onClick={handleChangeDirtyPattern}
            >
              Kir Modelini Değiştir
            </button>
          </div>
        </div>

        <div className="report-panel">
          <h2 className="report-title">Performans Raporu</h2>

          {selectedAgent && (
            <div className="agent-info">
              <div className="agent-name">
                {selectedAgent === "reflex" && "⚡ Reflex Ajan"}
                {selectedAgent === "model" && "🧠 Model Tabanlı Ajan"}
                {selectedAgent === "goal" && "🎯 Hedef Tabanlı Ajan"}
                {selectedAgent === "utility" && "📊 Fayda Tabanlı Ajan"}
              </div>
              <div className="agent-description">
                {selectedAgent === "reflex" && "Sadece mevcut duruma bakar, sabit bir zigzag deseni takip eder. Hafızası yok, planlama yapmaz."}
                {selectedAgent === "model" && "Geçmiş durumları hatırlar. Ziyaret ettiği kareleri bilir ve kirli komşuları tercih eder."}
                {selectedAgent === "goal" && "En yakın kirli kareyi hedefler. Doğrudan hedefe yönelir, gereksiz hareket yapmaz."}
                {selectedAgent === "utility" && "Her hareketin faydasını hesaplar. Birden fazla faktörü değerlendirerek en iyi kararı verir."}
              </div>
            </div>
          )}

          <div className="metrics-container">
            <div className="metric-card">
              <div className="metric-label">Hareket Sayısı</div>
              <div className="metric-value">{performance.moves}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Temizlenen Kare</div>
              <div className="metric-value">{performance.cleaned} / {performance.dirtyCells}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Enerji Kullanımı</div>
              <div className="metric-value">{performance.energy}</div>
            </div>
            <div className="metric-card highlight">
              <div className="metric-label">Verimlilik</div>
              <div className="metric-value">{performance.efficiency.toFixed(1)}%</div>
            </div>
          </div>

          <div className="analysis-section">
            <h3 className="analysis-title">Detaylı Analiz</h3>
            <div className="analysis-content">
              {!selectedAgent && (
                <p className="analysis-text">Performans analizi görmek için bir ajan seçin.</p>
              )}
              {selectedAgent && performance.moves === 0 && (
                <p className="analysis-text">Analiz başlatmak için "Simülasyonu Başlat" butonuna tıklayın.</p>
              )}
              {selectedAgent && performance.moves > 0 && (
                <div className="analysis-details">
                  <p className="analysis-text">
                    <strong>📊 Performans Özeti:</strong>
                  </p>
                  <ul className="analysis-list">
                    <li><strong>{performance.cleaned}</strong> kirli kareden <strong>{performance.dirtyCells}</strong> tanesi temizlendi (%{performance.efficiency.toFixed(1)})</li>
                    <li><strong>{performance.moves}</strong> hareket ile <strong>{performance.energy}</strong> enerji birimi kullanıldı</li>
                    <li>Temizlenen kare başına ortalama enerji: <strong>{(performance.energy / Math.max(1, performance.cleaned)).toFixed(2)}</strong></li>
                    <li>Temizlenen kare başına hareket: <strong>{(performance.moves / Math.max(1, performance.cleaned)).toFixed(2)}</strong></li>
                  </ul>

                  <p className="analysis-text">
                    <strong>🔍 Bu Ajanın Nasıl Çalıştığı:</strong>
                  </p>
                  <p className="analysis-text">
                    {selectedAgent === "reflex" &&
                      "⚡ Reflex Ajan: Sadece bulunduğu kareye bakar. Eğer kirliyse temizler, değilse önceden belirlenmiş bir desen (zigzag) takip eder. Hafızası olmadığı için aynı yeri tekrar ziyaret edebilir. Dağınık kirli kareler için verimsiz olabilir çünkü planlama yapmaz."}
                    {selectedAgent === "model" &&
                      "🧠 Model Tabanlı Ajan: Ziyaret ettiği tüm kareleri hatırlar. Önce kirli komşuları kontrol eder, yoksa ziyaret edilmemiş karelere gider. Bu sayede gereksiz tekrarları azaltır ve Reflex ajan'dan daha verimli çalışır."}
                    {selectedAgent === "goal" &&
                      "🎯 Hedef Tabanlı Ajan: Tüm kirli karelerin konumunu bilir ve en yakın olanına doğrudan gider. Hedef odaklı hareket ettiği için gereksiz hareket yapmaz. Bu sayede hem hareket sayısı hem de enerji kullanımı açısından çok verimlidir."}
                    {selectedAgent === "utility" &&
                      "📊 Fayda Tabanlı Ajan: Her hareket seçeneğinin faydasını hesaplar. Kirli kareler (+50 puan), ziyaret edilmemiş kareler (+10 puan), komşu kirli kare sayısı (+5 puan) gibi faktörleri değerlendirir. En yüksek faydayı sağlayan hareketi seçer. Genellikle en verimli sonuçları verir."}
                  </p>

                  <p className="analysis-text">
                    <strong>💡 Performans Değerlendirmesi:</strong>
                  </p>
                  <p className="analysis-text">
                    {selectedAgent === "reflex" && (
                      <>
                        <strong>Reflex Ajan Özellikleri:</strong><br />
                        • Verimlilik: %{performance.efficiency.toFixed(1)} - {performance.efficiency >= 80 ? "Mükemmel" : performance.efficiency >= 60 ? "İyi" : performance.efficiency >= 40 ? "Orta" : "Düşük"}<br />
                        • Bu ajan sabit bir zigzag deseni takip eder ve hafızası yoktur.<br />
                        • {performance.efficiency >= 70
                          ? "Bu sonuç Reflex ajan için oldukça iyi! Ancak genellikle diğer ajanlar daha verimli çalışır çünkü planlama yaparlar."
                          : "Reflex ajan planlama yapmadığı için dağınık kirli karelerde verimsiz olabilir. Model tabanlı, Hedef tabanlı veya Fayda tabanlı ajanlar daha iyi sonuç verebilir."}
                      </>
                    )}
                    {selectedAgent === "model" && (
                      <>
                        <strong>Model Tabanlı Ajan Özellikleri:</strong><br />
                        • Verimlilik: %{performance.efficiency.toFixed(1)} - {performance.efficiency >= 80 ? "Mükemmel" : performance.efficiency >= 60 ? "İyi" : performance.efficiency >= 40 ? "Orta" : "Düşük"}<br />
                        • Bu ajan ziyaret ettiği kareleri hatırlar ve kirli komşuları tercih eder.<br />
                        • {performance.efficiency >= 70
                          ? "Hafıza kullanımı sayesinde gereksiz tekrarları önledi ve verimli çalıştı. Hedef tabanlı ajan daha da verimli olabilir."
                          : "Hafıza kullanıyor ancak hedef odaklı olmadığı için bazı durumlarda daha iyi olabilir. Hedef tabanlı veya Fayda tabanlı ajanlar daha verimli olabilir."}
                      </>
                    )}
                    {selectedAgent === "goal" && (
                      <>
                        <strong>Hedef Tabanlı Ajan Özellikleri:</strong><br />
                        • Verimlilik: %{performance.efficiency.toFixed(1)} - {performance.efficiency >= 80 ? "Mükemmel" : performance.efficiency >= 60 ? "İyi" : performance.efficiency >= 40 ? "Orta" : "Düşük"}<br />
                        • Bu ajan en yakın kirli kareyi hedefler ve doğrudan oraya gider.<br />
                        • {performance.efficiency >= 70
                          ? "Hedef odaklı yaklaşımı sayesinde minimum hareket ve enerji ile maksimum temizlik yaptı. Çok verimli bir performans!"
                          : "Genellikle çok verimlidir. Bu sonuç beklenmedik olabilir - belki grid'de çok az kirli kare vardı veya simülasyon erken bitti. Fayda tabanlı ajan daha da verimli olabilir."}
                      </>
                    )}
                    {selectedAgent === "utility" && (
                      <>
                        <strong>Fayda Tabanlı Ajan Özellikleri:</strong><br />
                        • Verimlilik: %{performance.efficiency.toFixed(1)} - {performance.efficiency >= 80 ? "Mükemmel" : performance.efficiency >= 60 ? "İyi" : performance.efficiency >= 40 ? "Orta" : "Düşük"}<br />
                        • Bu ajan her hareketin faydasını hesaplar ve en optimal kararı verir.<br />
                        • {performance.efficiency >= 70
                          ? "Tüm faktörleri değerlendirerek en optimal kararları verdi ve en yüksek verimliliği elde etti. Mükemmel bir performans!"
                          : "Genellikle en iyi sonuçları verir. Bu durum beklenmedik - belki grid yapısı veya kirli kare dağılımı özel bir durum oluşturdu. Tekrar deneyin veya grid'i sıfırlayın."}
                      </>
                    )}
                  </p>

                  <div className="comparison-note">
                    <p className="analysis-text">
                      <strong>📈 Not:</strong> Adaletli bir karşılaştırma için ajanlar aynı kirli ortamda, aynı hız ve süre ile çalışacak şekilde ayarlandı. Simülasyon tamamlandıktan sonra performans sıralaması genellikle şu şekildedir (büyükten küçüğe): <strong>Fayda Tabanlı &gt; Hedef Tabanlı &gt; Model Tabanlı &gt; Reflex</strong>.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GridPage;


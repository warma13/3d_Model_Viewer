// 全局变量
let scene, camera, renderer, controls;
let currentModel = null;
let wireframeMode = false;
let gridHelper, axesHelper, ambientLight, directionalLights = [], floor;
let shadowsEnabled = false;
let floorVisible = false;
let gridVisible = false;
let axesVisible = false;
let ambientLightVisible = true;
let directionalLightVisible = true;
let ambientLightRotation = 0;
let textures = {};
let currentTexture = 'none';
let originalMaterials = new Map(); // 保存模型的原始材质

// 新增全局变量
let modelScale = 1.0;
let modelRotation = { x: 0, y: 0, z: 0 };
let modelPosition = { x: 0, y: 0, z: 0 };
let initialModelPosition = { x: 0, y: 0, z: 0 };
let isOrthographic = false;
let cameraDistance = 10;
let gridSize = 10;
let axesSize = 5;
let floorSize = 50;
let ambientLightColor = 0xffffff;
let directionalLightColors = [0xffffff, 0xffffff, 0xffffff, 0xffffff];
let materialType = 'standard';
let roughness = 0.5;
let metalness = 0.3;
let shininess = 30;
let emissiveColor = 0x000000;
let emissiveIntensity = 0;
let shadowMapResolution = 2048;
let shadowBias = -0.0001;
let antialiasLevel = 4;
let renderResolution = 100;
let bloomEnabled = false;

// 性能监控变量
let fps = 0;
let frameCount = 0;
let lastTime = Date.now();
let renderTime = 0;

// 初始化场景
function initScene() {
    // 创建场景
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f0f0);
    
    // 创建相机
    camera = new THREE.PerspectiveCamera(
        75, // 视角
        window.innerWidth / window.innerHeight, // 宽高比
        0.1, // 近平面
        1000 // 远平面
    );
    camera.position.z = 5;
    
    // 创建渲染器
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.getElementById('canvas-container').appendChild(renderer.domElement);
    
    // 添加灯光
    ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    
    // 添加四个方向的方向光
    const lightIntensity = 0.8; // 增加方向光强度，使阴影更明显
    const lightPositions = [
        [10, 20, 10],     // 右上前方
        [-10, 20, 10],     // 左上前方
        [10, 20, -10],     // 右上后方
        [-10, 20, -10]     // 左上后方
    ];
    
    lightPositions.forEach((position, index) => {
        const light = new THREE.DirectionalLight(0xffffff, lightIntensity);
        light.position.set(...position);
        light.castShadow = true;
        
        // 优化阴影设置
        light.shadow.mapSize.width = 4096; // 增加阴影贴图分辨率，提高阴影质量
        light.shadow.mapSize.height = 4096;
        light.shadow.camera.near = 0.5; // 调整近平面，减少阴影 acne
        light.shadow.camera.far = 150; // 增加远平面，确保阴影覆盖更大范围
        light.shadow.camera.left = -50;
        light.shadow.camera.right = 50;
        light.shadow.camera.top = 50;
        light.shadow.camera.bottom = -50;
        
        // 优化阴影偏差，减少阴影 acne
        light.shadow.bias = -0.0001;
        light.shadow.radius = 2;
        
        directionalLights.push(light);
        scene.add(light);
    });
    
    // 添加网格辅助线
    gridHelper = new THREE.GridHelper(10, 10);
    gridHelper.visible = gridVisible;
    scene.add(gridHelper);
    
    // 添加坐标轴辅助线
    axesHelper = new THREE.AxesHelper(5);
    axesHelper.visible = axesVisible;
    scene.add(axesHelper);
    
    // 创建地板
    const floorGeometry = new THREE.PlaneGeometry(50, 50);
    const floorMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x888888,
        side: THREE.DoubleSide
    });
    floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2;
    floor.receiveShadow = true;
    floor.visible = floorVisible;
    scene.add(floor);
    
    // 启用阴影
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
    // 初始化控制器
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    
    // 监听控制器的变化，同步相机距离
    controls.addEventListener('change', function() {
        // 计算相机到原点的距离
        const distance = camera.position.length();
        if (distance !== cameraDistance) {
            cameraDistance = distance;
            updateCameraDistanceUI();
        }
    });
    
    // 监听窗口大小变化
    window.addEventListener('resize', onWindowResize);
    
    // 监听文件选择
    document.getElementById('model-file').addEventListener('change', onFileSelected);
    
    // 监听文件夹选择
    const folderSelect = document.getElementById('folder-select');
    if (folderSelect) {
        folderSelect.addEventListener('change', onFolderSelected);
    }
    
    // 监听参数调整事件
    setupParamControls();
    
    // 初始化截图功能
    initScreenshotFrame();
    
    // 开始动画循环
    animate();
}

// 窗口大小变化处理
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// 动画循环
function animate() {
    const now = Date.now();
    const delta = now - lastTime;
    
    // 计算FPS
    frameCount++;
    if (now - lastTime >= 1000) {
        fps = frameCount;
        frameCount = 0;
        lastTime = now;
        
        // 更新性能信息显示
        updatePerformanceInfo();
    }
    
    // 计算渲染时间
    const renderStart = Date.now();
    controls.update();
    renderer.render(scene, camera);
    renderTime = Date.now() - renderStart;
    
    requestAnimationFrame(animate);
}

// 初始化侧边栏拉伸功能
function initResizableSidebars() {
    const leftPanel = document.querySelector('.left-panel');
    const rightPanel = document.querySelector('.right-panel');
    
    if (leftPanel) {
        makeResizable(leftPanel, 'right');
    }
    
    if (rightPanel) {
        makeResizable(rightPanel, 'left');
        
        // 初始化模型缩放控制的位置
        const scaleLine = document.getElementById('model-scale-line');
        const scaleHandle = document.getElementById('model-scale-handle');
        const screenshotButton = document.getElementById('fullscreen-screenshot-button');
        if (scaleLine && scaleHandle) {
            const rightPanelWidth = parseInt(window.getComputedStyle(rightPanel).width, 10);
            const rightPos = rightPanelWidth + 30;
            scaleLine.style.right = rightPos + 'px';
            scaleHandle.style.right = (rightPos - 10) + 'px';
            // 更新截屏按钮位置
            if (screenshotButton) {
                screenshotButton.style.right = (rightPos + 50) + 'px';
            }
        }
    }
}

// 使元素可拉伸
function makeResizable(element, direction) {
    let isResizing = false;
    let startX;
    let startWidth;
    
    // 创建拉伸手柄
    const handle = document.createElement('div');
    handle.style.position = 'absolute';
    handle.style.top = '0';
    handle.style.bottom = '0';
    handle.style.width = '5px';
    handle.style.cursor = direction === 'right' ? 'col-resize' : 'col-resize';
    handle.style.backgroundColor = 'transparent';
    handle.style[direction] = '0';
    handle.style.userSelect = 'none';
    
    // 添加悬停效果
    handle.addEventListener('mouseover', function() {
        this.style.backgroundColor = 'rgba(0, 0, 0, 0.1)';
    });
    
    handle.addEventListener('mouseout', function() {
        if (!isResizing) {
            this.style.backgroundColor = 'transparent';
        }
    });
    
    // 鼠标按下事件
    handle.addEventListener('mousedown', function(e) {
        isResizing = true;
        startX = e.clientX;
        startWidth = parseInt(document.defaultView.getComputedStyle(element).width, 10);
        this.style.backgroundColor = 'rgba(0, 0, 0, 0.2)';
        
        // 阻止默认行为
        e.preventDefault();
    });
    
    // 鼠标移动事件
    document.addEventListener('mousemove', function(e) {
        if (!isResizing) return;
        
        const width = direction === 'right' ? startWidth + (e.clientX - startX) : startWidth - (e.clientX - startX);
        
        // 限制最小和最大宽度
        if (width >= 200 && width <= 400) {
            element.style.width = width + 'px';
            // 更新场景大小
            onWindowResize();
            
            // 如果是右侧面板，更新模型缩放控制的位置
            if (element.classList.contains('right-panel')) {
                const scaleLine = document.getElementById('model-scale-line');
                const scaleHandle = document.getElementById('model-scale-handle');
                const screenshotButton = document.getElementById('fullscreen-screenshot-button');
                if (scaleLine && scaleHandle) {
                    // 计算新的右侧位置
                    const rightPos = parseInt(width) + 30;
                    scaleLine.style.right = rightPos + 'px';
                    scaleHandle.style.right = (rightPos - 10) + 'px';
                    // 更新截屏按钮位置
                    if (screenshotButton) {
                        screenshotButton.style.right = (rightPos + 50) + 'px';
                    }
                }
            }
        }
    });
    
    // 鼠标释放事件
    document.addEventListener('mouseup', function() {
        if (isResizing) {
            isResizing = false;
            handle.style.backgroundColor = 'transparent';
        }
    });
    
    element.appendChild(handle);
}

// 初始化模型缩放控制
function initModelScaleControl() {
    const scaleHandle = document.getElementById('model-scale-handle');
    if (!scaleHandle) return;
    
    let isScaling = false;
    let startY;
    let startScale = 1;
    let handleRect;
    
    // 添加CSS过渡效果，实现平滑移动
    scaleHandle.style.transition = 'transform 0.3s ease';
    
    // 鼠标按下事件
    scaleHandle.addEventListener('mousedown', function(e) {
        isScaling = true;
        startY = e.clientY;
        handleRect = scaleHandle.getBoundingClientRect();
        if (currentModel) {
            startScale = currentModel.scale.x;
        }
        // 暂时禁用过渡效果，使手柄跟随鼠标实时移动
        scaleHandle.style.transition = 'none';
        e.preventDefault();
    });
    
    // 鼠标移动事件
    document.addEventListener('mousemove', function(e) {
        if (!isScaling || !currentModel || !handleRect) return;
        
        // 计算鼠标在竖线上的相对位置（0-1）
        let relativeY = (e.clientY - handleRect.top) / handleRect.height;
        // 限制相对位置在0-1之间
        relativeY = Math.max(0, Math.min(1, relativeY));
        
        // 更新手柄位置，使其跟随鼠标移动
        const translateY = (relativeY - 0.5) * handleRect.height;
        scaleHandle.style.transform = `translateY(${translateY}px)`;
        
        // 计算缩放系数，越往上下两端缩放倍率越大
        // 使用二次函数，中间缩放倍率小，两端缩放倍率大
        let scaleFactor;
        if (relativeY < 0.5) {
            // 上半部分，向上拖动放大
            scaleFactor = (0.5 - relativeY) * 2;
        } else {
            // 下半部分，向下拖动缩小
            scaleFactor = (relativeY - 0.5) * 2;
        }
        
        // 应用非线性缩放，使两端缩放倍率更大
        scaleFactor = Math.pow(scaleFactor, 2) * 10;
        
        // 计算新的缩放比例
        let newScale;
        if (relativeY < 0.5) {
            // 上半部分，向上拖动放大
            newScale = startScale * (1 + scaleFactor);
        } else {
            // 下半部分，向下拖动缩小
            newScale = startScale / (1 + scaleFactor);
        }
        
        // 限制缩放范围
        newScale = Math.max(0.1, Math.min(10, newScale));
        
        // 更新全局缩放变量
        modelScale = newScale;
        
        // 应用缩放
        updateModelTransform();
        
        // 调整地板位置到模型底部
        adjustFloorPosition();
        
        // 更新UI控件
        const modelScaleInput = document.getElementById('model-scale-input');
        const modelScaleSlider = document.getElementById('model-scale-slider');
        if (modelScaleInput) modelScaleInput.value = modelScale;
        if (modelScaleSlider) modelScaleSlider.value = modelScale;
    });
    
    // 鼠标释放事件
    document.addEventListener('mouseup', function() {
        if (isScaling) {
            isScaling = false;
            // 重新启用过渡效果
            scaleHandle.style.transition = 'transform 0.3s ease';
            // 重置手柄位置到中间
            scaleHandle.style.transform = 'translateY(0)';
        }
    });
    
    // 鼠标离开事件
    document.addEventListener('mouseleave', function() {
        if (isScaling) {
            isScaling = false;
            // 重新启用过渡效果
            scaleHandle.style.transition = 'transform 0.3s ease';
            // 重置手柄位置到中间
            scaleHandle.style.transform = 'translateY(0)';
        }
    });
}

// 初始化环境光旋转控制
function initAmbientLightControl() {
    const rotationCircle = document.getElementById('ambient-light-rotation');
    const rotationHandle = document.getElementById('ambient-light-handle');
    if (!rotationCircle || !rotationHandle) return;
    
    let isDragging = false;
    
    // 计算点击位置并更新手柄
    function updateHandlePosition(e) {
        const circleRect = rotationCircle.getBoundingClientRect();
        const circleCenterX = circleRect.left + circleRect.width / 2;
        const circleCenterY = circleRect.top + circleRect.height / 2;
        
        // 计算鼠标相对于圆心的角度
        const deltaX = e.clientX - circleCenterX;
        const deltaY = e.clientY - circleCenterY;
        let angle = Math.atan2(deltaY, deltaX);
        
        // 转换为0-2π范围
        angle = (angle + Math.PI * 2) % (Math.PI * 2);
        
        // 更新环境光旋转角度
        ambientLightRotation = angle;
        
        // 更新手柄位置
        const radius = circleRect.width / 2 - 8;
        const handleX = Math.cos(angle) * radius;
        const handleY = Math.sin(angle) * radius;
        rotationHandle.style.transform = `translate(${handleX}px, ${handleY}px)`;
        
        // 更新环境光方向
        updateAmbientLightDirection();
    }
    
    // 圆环点击事件
    rotationCircle.addEventListener('click', function(e) {
        updateHandlePosition(e);
    });
    
    // 鼠标按下事件（整个圆环都可以开始拖动）
    rotationCircle.addEventListener('mousedown', function(e) {
        isDragging = true;
        updateHandlePosition(e);
        e.preventDefault();
    });
    
    // 鼠标移动事件
    document.addEventListener('mousemove', function(e) {
        if (!isDragging) return;
        updateHandlePosition(e);
    });
    
    // 鼠标释放事件
    document.addEventListener('mouseup', function() {
        isDragging = false;
    });
    
    // 鼠标离开事件
    document.addEventListener('mouseleave', function() {
        isDragging = false;
    });
}

// 更新环境光方向
function updateAmbientLightDirection() {
    // 环境光本身没有方向，但我们可以通过调整四个方向光的强度来模拟环境光旋转效果
    const angleStep = Math.PI / 2;
    const lightCount = directionalLights.length;
    
    directionalLights.forEach((light, index) => {
        // 计算每个灯光的角度
        const lightAngle = (index * angleStep + ambientLightRotation) % (Math.PI * 2);
        // 计算强度，基于角度差的余弦值
        const intensity = 0.2 + 0.2 * Math.cos(lightAngle);
        light.intensity = Math.max(0, intensity);
    });
}

// 生成基本贴图
function generateTextures() {
    // 棋盘格贴图
    const checkerboardCanvas = document.createElement('canvas');
    checkerboardCanvas.width = 128;
    checkerboardCanvas.height = 128;
    const checkerboardCtx = checkerboardCanvas.getContext('2d');
    
    const size = 16;
    for (let y = 0; y < checkerboardCanvas.height; y++) {
        for (let x = 0; x < checkerboardCanvas.width; x++) {
            const isBlack = (Math.floor(x / size) + Math.floor(y / size)) % 2 === 0;
            checkerboardCtx.fillStyle = isBlack ? '#000' : '#fff';
            checkerboardCtx.fillRect(x, y, 1, 1);
        }
    }
    textures.checkerboard = new THREE.CanvasTexture(checkerboardCanvas);
    textures.checkerboard.wrapS = THREE.RepeatWrapping;
    textures.checkerboard.wrapT = THREE.RepeatWrapping;
    textures.checkerboard.repeat.set(4, 4);
    
    // 网格贴图
    const gridCanvas = document.createElement('canvas');
    gridCanvas.width = 128;
    gridCanvas.height = 128;
    const gridCtx = gridCanvas.getContext('2d');
    
    gridCtx.fillStyle = '#fff';
    gridCtx.fillRect(0, 0, gridCanvas.width, gridCanvas.height);
    gridCtx.strokeStyle = '#000';
    gridCtx.lineWidth = 1;
    
    const gridSize = 16;
    for (let x = 0; x <= gridCanvas.width; x += gridSize) {
        gridCtx.beginPath();
        gridCtx.moveTo(x, 0);
        gridCtx.lineTo(x, gridCanvas.height);
        gridCtx.stroke();
    }
    for (let y = 0; y <= gridCanvas.height; y += gridSize) {
        gridCtx.beginPath();
        gridCtx.moveTo(0, y);
        gridCtx.lineTo(gridCanvas.width, y);
        gridCtx.stroke();
    }
    textures.grid = new THREE.CanvasTexture(gridCanvas);
    textures.grid.wrapS = THREE.RepeatWrapping;
    textures.grid.wrapT = THREE.RepeatWrapping;
    textures.grid.repeat.set(4, 4);
    
    // 噪点贴图
    const noiseCanvas = document.createElement('canvas');
    noiseCanvas.width = 128;
    noiseCanvas.height = 128;
    const noiseCtx = noiseCanvas.getContext('2d');
    const noiseImageData = noiseCtx.createImageData(noiseCanvas.width, noiseCanvas.height);
    const data = noiseImageData.data;
    
    for (let i = 0; i < data.length; i += 4) {
        const value = Math.random() * 255;
        data[i] = value;     // R
        data[i + 1] = value; // G
        data[i + 2] = value; // B
        data[i + 3] = 255;   // A
    }
    noiseCtx.putImageData(noiseImageData, 0, 0);
    textures.noise = new THREE.CanvasTexture(noiseCanvas);
    textures.noise.wrapS = THREE.RepeatWrapping;
    textures.noise.wrapT = THREE.RepeatWrapping;
    textures.noise.repeat.set(4, 4);
}

// 保存模型的原始材质
function saveOriginalMaterials() {
    if (!currentModel) return;
    
    originalMaterials.clear();
    currentModel.traverse(function(child) {
        if (child.isMesh) {
            // 保存原始材质
            originalMaterials.set(child.uuid, child.material.clone());
        }
    });
}

// 应用贴图到模型
function applyTexture(textureType) {
    currentTexture = textureType;
    
    if (!currentModel) return;
    
    currentModel.traverse(function(child) {
        if (child.isMesh) {
            // 保存原始材质（仅在首次应用贴图时）
            if (!originalMaterials.has(child.uuid)) {
                originalMaterials.set(child.uuid, child.material.clone());
            }
            
            // 保存原始颜色
            const originalColor = child.material.color.clone();
            
            if (textureType === 'none') {
                // 移除贴图，使用纯色
                child.material = new THREE.MeshStandardMaterial({
                    color: originalColor,
                    wireframe: wireframeMode,
                    side: THREE.FrontSide,
                    shadowSide: THREE.BackSide
                });
            } else if (textureType === 'original') {
                // 恢复原始材质
                const originalMaterial = originalMaterials.get(child.uuid);
                if (originalMaterial) {
                    child.material = originalMaterial.clone();
                    child.material.wireframe = wireframeMode;
                }
            } else if (textures[textureType]) {
                // 应用贴图
                child.material = new THREE.MeshStandardMaterial({
                    color: originalColor,
                    map: textures[textureType],
                    wireframe: wireframeMode,
                    side: THREE.FrontSide,
                    shadowSide: THREE.BackSide
                });
            }
        }
    });
}

// 从文件加载纹理
function loadTextureFromFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function(e) {
            const texture = new THREE.TextureLoader().load(
                e.target.result,
                () => resolve(texture),
                undefined,
                () => reject(new Error('Failed to load texture'))
            );
            texture.wrapS = THREE.RepeatWrapping;
            texture.wrapT = THREE.RepeatWrapping;
            texture.repeat.set(4, 4);
        };
        reader.onerror = function() {
            reject(new Error('Failed to read file'));
        };
        reader.readAsDataURL(file);
    });
}

// 更新性能信息显示
function updatePerformanceInfo() {
    const fpsElement = document.getElementById('fps-value');
    const renderTimeElement = document.getElementById('render-time-value');
    const performanceLevelElement = document.getElementById('performance-level');
    const optimizationTipsElement = document.getElementById('optimization-tips');
    
    if (fpsElement) fpsElement.textContent = fps + ' FPS';
    if (renderTimeElement) renderTimeElement.textContent = renderTime.toFixed(2) + ' ms';
    
    // 计算性能等级
    let performanceLevel = '优秀';
    if (fps < 30) performanceLevel = '良好';
    if (fps < 20) performanceLevel = '一般';
    if (fps < 10) performanceLevel = '较差';
    
    if (performanceLevelElement) performanceLevelElement.textContent = performanceLevel;
    
    // 生成优化建议
    let tips = [];
    if (fps < 30) {
        tips.push('降低阴影贴图分辨率');
        tips.push('减少方向光数量');
        tips.push('降低渲染分辨率');
    }
    if (tips.length === 0) {
        tips.push('性能良好，无需优化');
    }
    
    if (optimizationTipsElement) optimizationTipsElement.textContent = tips.join('; ');
}

// 更新相机距离参数显示
function updateCameraDistanceUI() {
    const cameraDistanceInput = document.getElementById('camera-distance-input');
    const cameraDistanceSlider = document.getElementById('camera-distance-slider');
    if (cameraDistanceInput) cameraDistanceInput.value = cameraDistance;
    if (cameraDistanceSlider) cameraDistanceSlider.value = cameraDistance;
}

// 获取等距视角距离值
function getIsometricDistance() {
    const isometricDistanceInput = document.getElementById('isometric-distance-input');
    if (isometricDistanceInput) {
        return parseFloat(isometricDistanceInput.value) || 1;
    }
    return 1;
}

// 获取正交视角距离值
function getOrthographicDistance() {
    const orthographicDistanceInput = document.getElementById('orthographic-distance-input');
    if (orthographicDistanceInput) {
        return parseFloat(orthographicDistanceInput.value) || 1;
    }
    return 1;
}

// 设置相机预设视图
function setCameraPreset(preset) {
    if (!camera || !controls) return;
    
    switch (preset) {
        case 'front':
        case 'back':
        case 'left':
        case 'right':
        case 'top':
        case 'bottom':
            // 获取正交视角距离值
            cameraDistance = getOrthographicDistance();
            
            // 根据视角设置相机位置
            switch (preset) {
                case 'front':
                    camera.position.set(0, 0, cameraDistance);
                    break;
                case 'back':
                    camera.position.set(0, 0, -cameraDistance);
                    break;
                case 'left':
                    camera.position.set(-cameraDistance, 0, 0);
                    break;
                case 'right':
                    camera.position.set(cameraDistance, 0, 0);
                    break;
                case 'top':
                    camera.position.set(0, cameraDistance, 0);
                    break;
                case 'bottom':
                    camera.position.set(0, -cameraDistance, 0);
                    break;
            }
            break;
        
        case 'isometric-front-right':
        case 'isometric-front-left':
        case 'isometric-back-right':
        case 'isometric-back-left':
            // 获取等距视角距离值
            cameraDistance = getIsometricDistance();
            
            // 使用实际的相机距离计算位置
            const isometricDistance = cameraDistance;
            
            // 根据视角设置相机位置
            switch (preset) {
                case 'isometric-front-right':
                    // 前右等距视角 (1, 1, 1) 方向
                    camera.position.set(isometricDistance * 0.707, isometricDistance * 0.707, isometricDistance * 0.707);
                    break;
                case 'isometric-front-left':
                    // 前左等距视角 (-1, 1, 1) 方向
                    camera.position.set(-isometricDistance * 0.707, isometricDistance * 0.707, isometricDistance * 0.707);
                    break;
                case 'isometric-back-right':
                    // 后右等距视角 (1, 1, -1) 方向
                    camera.position.set(isometricDistance * 0.707, isometricDistance * 0.707, -isometricDistance * 0.707);
                    break;
                case 'isometric-back-left':
                    // 后左等距视角 (-1, 1, -1) 方向
                    camera.position.set(-isometricDistance * 0.707, isometricDistance * 0.707, -isometricDistance * 0.707);
                    break;
            }
            break;
    }
    
    camera.lookAt(0, 0, 0);
    controls.update();
    
    // 更新相机距离参数显示
    updateCameraDistanceUI();
}

// 更新模型变换
function updateModelTransform() {
    if (!currentModel) return;
    
    currentModel.scale.set(modelScale, modelScale, modelScale);
    currentModel.rotation.set(
        THREE.MathUtils.degToRad(modelRotation.x),
        THREE.MathUtils.degToRad(modelRotation.y),
        THREE.MathUtils.degToRad(modelRotation.z)
    );
    currentModel.position.set(modelPosition.x, modelPosition.y, modelPosition.z);
    
    // 确保坐标轴辅助线位于模型中心
    if (axesHelper) {
        // 计算模型的边界框和中心
        const box = new THREE.Box3().setFromObject(currentModel);
        const center = box.getCenter(new THREE.Vector3());
        
        // 将坐标轴辅助线放置在模型的世界中心
            axesHelper.position.copy(center);
    }
}

// 更新显示控制
function updateDisplayControls() {
    if (gridHelper) {
        // 保存当前网格位置
        let gridPositionY = -2;
        if (floor) {
            gridPositionY = floor.position.y;
        }
        
        // 移除旧的网格辅助线
        scene.remove(gridHelper);
        // 创建新的网格辅助线
        gridHelper = new THREE.GridHelper(gridSize, gridSize);
        gridHelper.position.y = gridPositionY;
        scene.add(gridHelper);
        gridHelper.visible = gridVisible;
    }
    
    if (axesHelper) {
        // 移除旧的坐标轴辅助线
        scene.remove(axesHelper);
        // 创建新的坐标轴辅助线
        axesHelper = new THREE.AxesHelper(axesSize);
        
        // 计算模型的边界框和中心
        if (currentModel) {
            const box = new THREE.Box3().setFromObject(currentModel);
            const center = box.getCenter(new THREE.Vector3());
            axesHelper.position.copy(center);
        }
        
        scene.add(axesHelper);
        axesHelper.visible = axesVisible;
    }
    
    if (floor) {
        // 保存当前地板位置
        let floorPositionY = floor.position.y;
        
        // 移除旧的地板
        scene.remove(floor);
        floor.geometry.dispose();
        // 创建新的地板
        const floorGeometry = new THREE.PlaneGeometry(floorSize, floorSize);
        const floorMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x888888,
            side: THREE.DoubleSide
        });
        floor = new THREE.Mesh(floorGeometry, floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = floorPositionY;
        floor.receiveShadow = true;
        scene.add(floor);
        floor.visible = floorVisible;
        
        // 同时更新网格位置，使其与地板保持一致
        if (gridHelper) {
            gridHelper.position.y = floorPositionY;
        }
    }
}

// 更新光照
function updateLighting() {
    if (ambientLight) {
        ambientLight.color.set(ambientLightColor);
    }
    
    directionalLights.forEach((light, index) => {
        if (light && directionalLightColors[index]) {
            light.color.set(directionalLightColors[index]);
        }
    });
}

// 更新材质属性
function updateMaterials() {
    if (!currentModel) return;
    
    currentModel.traverse(function(child) {
        if (child.isMesh) {
            const originalColor = child.material.color.clone();
            const originalMap = child.material.map;
            
            let newMaterial;
            switch (materialType) {
                case 'standard':
                    newMaterial = new THREE.MeshStandardMaterial({
                        color: originalColor,
                        wireframe: wireframeMode,
                        side: THREE.FrontSide,
                        shadowSide: THREE.BackSide,
                        roughness: roughness,
                        metalness: metalness,
                        emissive: emissiveColor,
                        emissiveIntensity: emissiveIntensity,
                        map: originalMap
                    });
                    break;
                case 'physical':
                    newMaterial = new THREE.MeshPhysicalMaterial({
                        color: originalColor,
                        wireframe: wireframeMode,
                        side: THREE.FrontSide,
                        shadowSide: THREE.BackSide,
                        roughness: roughness,
                        metalness: metalness,
                        emissive: emissiveColor,
                        emissiveIntensity: emissiveIntensity,
                        map: originalMap
                    });
                    break;
                case 'lambert':
                    newMaterial = new THREE.MeshLambertMaterial({
                        color: originalColor,
                        wireframe: wireframeMode,
                        side: THREE.FrontSide,
                        emissive: emissiveColor,
                        emissiveIntensity: emissiveIntensity,
                        map: originalMap
                    });
                    break;
                default:
                    newMaterial = child.material;
            }
            
            child.material = newMaterial;
        }
    });
}

// 更新阴影设置
function updateShadows() {
    directionalLights.forEach(light => {
        if (light) {
            light.shadow.mapSize.width = shadowMapResolution;
            light.shadow.mapSize.height = shadowMapResolution;
            light.shadow.bias = shadowBias;
        }
    });
}

// 更新渲染质量
function updateRenderQuality() {
    if (renderer) {
        // 抗锯齿设置已在初始化时设置，这里可以根据需要调整
        // 渲染分辨率可以通过调整renderer.setSize来实现
    }
}

// 截图功能全局变量
let screenshotFrame = null;
let screenshotParams = {
    x: 0,
    y: 0,
    width: 800,
    height: 600
};

// 初始化截图区域框
function initScreenshotFrame() {
    // 移除已存在的截图框
    if (screenshotFrame) {
        document.body.removeChild(screenshotFrame);
    }
    
    // 创建新的截图框
    screenshotFrame = document.createElement('div');
    screenshotFrame.className = 'screenshot-frame';
    // 默认隐藏截图框
    screenshotFrame.style.display = 'none';
    document.body.appendChild(screenshotFrame);
    
    // 设置默认截图区域中心在屏幕中心
    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;
    const defaultWidth = 800;
    const defaultHeight = 600;
    
    screenshotParams = {
        x: (screenWidth - defaultWidth) / 2,
        y: (screenHeight - defaultHeight) / 2,
        width: defaultWidth,
        height: defaultHeight
    };
    
    // 更新UI控件
    document.getElementById('screenshot-x').value = screenshotParams.x;
    document.getElementById('screenshot-y').value = screenshotParams.y;
    document.getElementById('screenshot-width').value = screenshotParams.width;
    document.getElementById('screenshot-height').value = screenshotParams.height;
    
    // 更新截图框位置和大小
    updateScreenshotFrame();
}

// 更新截图区域框
function updateScreenshotFrame() {
    if (!screenshotFrame) return;
    
    screenshotFrame.style.left = screenshotParams.x + 'px';
    screenshotFrame.style.top = screenshotParams.y + 'px';
    screenshotFrame.style.width = screenshotParams.width + 'px';
    screenshotFrame.style.height = screenshotParams.height + 'px';
}

// 截图并保存
function takeScreenshot() {
    if (!renderer) return;
    
    // 隐藏截图框
    if (screenshotFrame) {
        screenshotFrame.style.display = 'none';
    }
    
    // 创建临时渲染器用于截图
    const screenshotRenderer = new THREE.WebGLRenderer({ 
        antialias: true,
        preserveDrawingBuffer: true 
    });
    screenshotRenderer.setSize(screenshotParams.width, screenshotParams.height);
    
    // 渲染场景
    screenshotRenderer.render(scene, camera);
    
    // 获取截图数据
    const screenshotDataURL = screenshotRenderer.domElement.toDataURL('image/png');
    
    // 恢复截图框显示
    if (screenshotFrame) {
        screenshotFrame.style.display = 'block';
    }
    
    // 创建下载链接
    const link = document.createElement('a');
    link.href = screenshotDataURL;
    link.download = 'screenshot_' + Date.now() + '.png';
    link.click();
    
    // 清理临时渲染器
    screenshotRenderer.dispose();
}

// 全屏截图
function takeFullscreenScreenshot() {
    if (!renderer) return;
    
    // 隐藏截图框
    if (screenshotFrame) {
        screenshotFrame.style.display = 'none';
    }
    
    // 使用当前渲染器的大小
    const width = renderer.domElement.width;
    const height = renderer.domElement.height;
    
    // 创建临时渲染器用于截图
    const screenshotRenderer = new THREE.WebGLRenderer({ 
        antialias: true,
        preserveDrawingBuffer: true 
    });
    screenshotRenderer.setSize(width, height);
    
    // 渲染场景
    screenshotRenderer.render(scene, camera);
    
    // 获取截图数据
    const screenshotDataURL = screenshotRenderer.domElement.toDataURL('image/png');
    
    // 恢复截图框显示
    if (screenshotFrame) {
        screenshotFrame.style.display = 'block';
    }
    
    // 创建下载链接
    const link = document.createElement('a');
    link.href = screenshotDataURL;
    link.download = 'fullscreen_screenshot_' + Date.now() + '.png';
    link.click();
    
    // 清理临时渲染器
    screenshotRenderer.dispose();
}

// 等距视角截图打包功能
function takeIsometricScreenshots() {
    if (!renderer) return;
    
    // 隐藏截图框
    if (screenshotFrame) {
        screenshotFrame.style.display = 'none';
    }
    
    // 等距视角预设列表
    const isometricPresets = [
        'isometric-front-right',
        'isometric-front-left',
        'isometric-back-right',
        'isometric-back-left'
    ];
    
    // 截图数据数组
    const screenshots = [];
    
    // 递归函数，依次切换视角并截图
    function captureNextPreset(index) {
        if (index >= isometricPresets.length) {
            // 所有视角都已截图完成，准备打包
            downloadScreenshotsAsZip(screenshots);
            return;
        }
        
        // 切换到当前等距视角
        setCameraPreset(isometricPresets[index]);
        
        // 等待一小段时间确保渲染完成
        setTimeout(() => {
            // 使用当前渲染器的大小
            const width = renderer.domElement.width;
            const height = renderer.domElement.height;
            
            // 创建临时渲染器用于截图
            const screenshotRenderer = new THREE.WebGLRenderer({ 
                antialias: true,
                preserveDrawingBuffer: true 
            });
            screenshotRenderer.setSize(width, height);
            
            // 渲染场景
            screenshotRenderer.render(scene, camera);
            
            // 获取截图数据
            const screenshotDataURL = screenshotRenderer.domElement.toDataURL('image/png');
            
            // 清理临时渲染器
            screenshotRenderer.dispose();
            
            // 保存截图数据
            screenshots.push({
                name: `isometric_${isometricPresets[index]}_${Date.now()}.png`,
                data: screenshotDataURL
            });
            
            // 继续处理下一个视角
            captureNextPreset(index + 1);
        }, 500); // 等待500毫秒确保渲染完成
    }
    
    // 开始截图过程
    captureNextPreset(0);
}

// 下载截图为压缩包
function downloadScreenshotsAsZip(screenshots) {
    // 检查是否有JSZip库
    if (typeof JSZip === 'undefined') {
        // 如果没有JSZip库，单独下载每个截图
        screenshots.forEach(screenshot => {
            const link = document.createElement('a');
            link.href = screenshot.data;
            link.download = screenshot.name;
            link.click();
        });
        
        // 不显示弹窗提示
        return;
    }
    
    // 创建JSZip实例
    const zip = new JSZip();
    
    // 添加每个截图到压缩包
    screenshots.forEach(screenshot => {
        // 从data URL中提取二进制数据
        const data = screenshot.data.split(',')[1];
        const binaryData = atob(data);
        const arrayBuffer = new ArrayBuffer(binaryData.length);
        const uint8Array = new Uint8Array(arrayBuffer);
        
        for (let i = 0; i < binaryData.length; i++) {
            uint8Array[i] = binaryData.charCodeAt(i);
        }
        
        // 添加到压缩包
        zip.file(screenshot.name, arrayBuffer, { binary: true });
    });
    
    // 生成压缩包并下载
    zip.generateAsync({ type: 'blob' }).then(function(blob) {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `isometric_screenshots_${Date.now()}.zip`;
        link.click();
        
        // 不恢复截图框显示，保持隐藏状态
        
        // 不显示弹窗提示
    });
}

// 重置截图区域
function resetScreenshotArea() {
    // 设置截图区域中心在屏幕中心
    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;
    const defaultWidth = 800;
    const defaultHeight = 600;
    
    screenshotParams = {
        x: (screenWidth - defaultWidth) / 2,
        y: (screenHeight - defaultHeight) / 2,
        width: defaultWidth,
        height: defaultHeight
    };
    
    // 更新UI控件
    document.getElementById('screenshot-x').value = screenshotParams.x;
    document.getElementById('screenshot-y').value = screenshotParams.y;
    document.getElementById('screenshot-width').value = screenshotParams.width;
    document.getElementById('screenshot-height').value = screenshotParams.height;
    
    // 更新截图预设为自定义
    const presetSelect = document.getElementById('screenshot-preset');
    if (presetSelect) {
        presetSelect.value = 'custom';
    }
    
    // 更新截图框
    updateScreenshotFrame();
}

// 应用截图预设
function applyScreenshotPreset(preset) {
    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;
    let width, height;
    
    // 根据预设设置尺寸
    switch (preset) {
        case '16:9':
            width = 1920;
            height = 1080;
            break;
        case '4:3':
            width = 1024;
            height = 768;
            break;
        case '1:1':
            width = 800;
            height = 800;
            break;
        case '21:9':
            width = 2560;
            height = 1080;
            break;
        case 'mobile':
            width = 1080;
            height = 1920;
            break;
        default:
            return; // 自定义预设不做处理
    }
    
    // 计算居中位置
    const x = (screenWidth - width) / 2;
    const y = (screenHeight - height) / 2;
    
    // 更新截图参数
    screenshotParams = {
        x: Math.max(0, Math.round(x)),
        y: Math.max(0, Math.round(y)),
        width: width,
        height: height
    };
    
    // 更新UI控件
    document.getElementById('screenshot-x').value = screenshotParams.x;
    document.getElementById('screenshot-y').value = screenshotParams.y;
    document.getElementById('screenshot-width').value = screenshotParams.width;
    document.getElementById('screenshot-height').value = screenshotParams.height;
    
    // 更新截图框
    updateScreenshotFrame();
}

// 初始化新增参数的事件监听器
function initNewParamsControls() {
    // 模型变换控制
    const modelScaleSlider = document.getElementById('model-scale-slider');
    const modelScaleInput = document.getElementById('model-scale-input');
    if (modelScaleSlider && modelScaleInput) {
        modelScaleSlider.addEventListener('input', function() {
            modelScale = parseFloat(this.value);
            modelScaleInput.value = modelScale;
            updateModelTransform();
        });
        modelScaleInput.addEventListener('input', function() {
            modelScale = parseFloat(this.value);
            modelScaleSlider.value = modelScale;
            updateModelTransform();
        });
    }
    
    const modelRotationXSlider = document.getElementById('model-rotation-x-slider');
    const modelRotationXInput = document.getElementById('model-rotation-x-input');
    if (modelRotationXSlider && modelRotationXInput) {
        modelRotationXSlider.addEventListener('input', function() {
            modelRotation.x = parseFloat(this.value);
            modelRotationXInput.value = modelRotation.x;
            updateModelTransform();
        });
        modelRotationXInput.addEventListener('input', function() {
            modelRotation.x = parseFloat(this.value);
            modelRotationXSlider.value = modelRotation.x;
            updateModelTransform();
        });
    }
    
    const modelRotationYSlider = document.getElementById('model-rotation-y-slider');
    const modelRotationYInput = document.getElementById('model-rotation-y-input');
    if (modelRotationYSlider && modelRotationYInput) {
        modelRotationYSlider.addEventListener('input', function() {
            modelRotation.y = parseFloat(this.value);
            modelRotationYInput.value = modelRotation.y;
            updateModelTransform();
        });
        modelRotationYInput.addEventListener('input', function() {
            modelRotation.y = parseFloat(this.value);
            modelRotationYSlider.value = modelRotation.y;
            updateModelTransform();
        });
    }
    
    const modelRotationZSlider = document.getElementById('model-rotation-z-slider');
    const modelRotationZInput = document.getElementById('model-rotation-z-input');
    if (modelRotationZSlider && modelRotationZInput) {
        modelRotationZSlider.addEventListener('input', function() {
            modelRotation.z = parseFloat(this.value);
            modelRotationZInput.value = modelRotation.z;
            updateModelTransform();
        });
        modelRotationZInput.addEventListener('input', function() {
            modelRotation.z = parseFloat(this.value);
            modelRotationZSlider.value = modelRotation.z;
            updateModelTransform();
        });
    }
    
    const modelPositionXSlider = document.getElementById('model-position-x-slider');
    const modelPositionXInput = document.getElementById('model-position-x-input');
    if (modelPositionXSlider && modelPositionXInput) {
        modelPositionXSlider.addEventListener('input', function() {
            modelPosition.x = parseFloat(this.value);
            modelPositionXInput.value = modelPosition.x;
            updateModelTransform();
        });
        modelPositionXInput.addEventListener('input', function() {
            modelPosition.x = parseFloat(this.value);
            modelPositionXSlider.value = modelPosition.x;
            updateModelTransform();
        });
    }
    
    const modelPositionYSlider = document.getElementById('model-position-y-slider');
    const modelPositionYInput = document.getElementById('model-position-y-input');
    if (modelPositionYSlider && modelPositionYInput) {
        modelPositionYSlider.addEventListener('input', function() {
            modelPosition.y = parseFloat(this.value);
            modelPositionYInput.value = modelPosition.y;
            updateModelTransform();
        });
        modelPositionYInput.addEventListener('input', function() {
            modelPosition.y = parseFloat(this.value);
            modelPositionYSlider.value = modelPosition.y;
            updateModelTransform();
        });
    }
    
    const modelPositionZSlider = document.getElementById('model-position-z-slider');
    const modelPositionZInput = document.getElementById('model-position-z-input');
    if (modelPositionZSlider && modelPositionZInput) {
        modelPositionZSlider.addEventListener('input', function() {
            modelPosition.z = parseFloat(this.value);
            modelPositionZInput.value = modelPosition.z;
            updateModelTransform();
        });
        modelPositionZInput.addEventListener('input', function() {
            modelPosition.z = parseFloat(this.value);
            modelPositionZSlider.value = modelPosition.z;
            updateModelTransform();
        });
    }
    
    // 相机控制
    const orthographicToggle = document.getElementById('orthographic-toggle');
    if (orthographicToggle) {
        orthographicToggle.addEventListener('change', function() {
            isOrthographic = this.checked;
            // 切换相机类型的逻辑
        });
    }
    
    const cameraDistanceSlider = document.getElementById('camera-distance-slider');
    const cameraDistanceInput = document.getElementById('camera-distance-input');
    if (cameraDistanceSlider && cameraDistanceInput) {
        function updateCameraDistance() {
            // 获取当前相机的方向
            const direction = new THREE.Vector3();
            camera.getWorldDirection(direction);
            
            // 确保相机看向原点
            camera.lookAt(0, 0, 0);
            
            // 根据方向和距离设置相机位置
            const newPosition = direction.multiplyScalar(-cameraDistance);
            camera.position.copy(newPosition);
            
            // 更新控制器
            if (controls) {
                controls.update();
            }
        }
        
        cameraDistanceSlider.addEventListener('input', function() {
            cameraDistance = parseFloat(this.value);
            cameraDistanceInput.value = cameraDistance;
            updateCameraDistance();
        });
        cameraDistanceInput.addEventListener('input', function() {
            cameraDistance = parseFloat(this.value);
            cameraDistanceSlider.value = cameraDistance;
            updateCameraDistance();
        });
    }
    
    // 等距视角距离控制
    const isometricDistanceInput = document.getElementById('isometric-distance-input');
    if (isometricDistanceInput) {
        isometricDistanceInput.addEventListener('input', function() {
            // 当等距视角距离变化时，更新相机距离并应用到当前视角
            const distance = parseFloat(this.value);
            cameraDistance = distance;
            // 同时更新相机控制的距离参数
            const cameraDistanceInput = document.getElementById('camera-distance-input');
            const cameraDistanceSlider = document.getElementById('camera-distance-slider');
            if (cameraDistanceInput) cameraDistanceInput.value = distance;
            if (cameraDistanceSlider) cameraDistanceSlider.value = distance;
            // 如果当前是等距视角，更新相机位置
            // 这里可以根据需要添加逻辑来更新当前相机位置
        });
    }
    
    // 正交视角距离控制
    const orthographicDistanceInput = document.getElementById('orthographic-distance-input');
    if (orthographicDistanceInput) {
        orthographicDistanceInput.addEventListener('input', function() {
            // 当正交视角距离变化时，更新相机距离并应用到当前视角
            const distance = parseFloat(this.value);
            cameraDistance = distance;
            // 同时更新相机控制的距离参数
            const cameraDistanceInput = document.getElementById('camera-distance-input');
            const cameraDistanceSlider = document.getElementById('camera-distance-slider');
            if (cameraDistanceInput) cameraDistanceInput.value = distance;
            if (cameraDistanceSlider) cameraDistanceSlider.value = distance;
            // 如果当前是正交视角，更新相机位置
            // 这里可以根据需要添加逻辑来更新当前相机位置
        });
    }
    
    // 显示控制增强
    const gridSizeSlider = document.getElementById('grid-size-slider');
    const gridSizeInput = document.getElementById('grid-size-input');
    if (gridSizeSlider && gridSizeInput) {
        gridSizeSlider.addEventListener('input', function() {
            gridSize = parseFloat(this.value);
            gridSizeInput.value = gridSize;
            updateDisplayControls();
        });
        gridSizeInput.addEventListener('input', function() {
            gridSize = parseFloat(this.value);
            gridSizeSlider.value = gridSize;
            updateDisplayControls();
        });
    }
    
    const axesSizeSlider = document.getElementById('axes-size-slider');
    const axesSizeInput = document.getElementById('axes-size-input');
    if (axesSizeSlider && axesSizeInput) {
        axesSizeSlider.addEventListener('input', function() {
            axesSize = parseFloat(this.value);
            axesSizeInput.value = axesSize;
            updateDisplayControls();
        });
        axesSizeInput.addEventListener('input', function() {
            axesSize = parseFloat(this.value);
            axesSizeSlider.value = axesSize;
            updateDisplayControls();
        });
    }
    
    const floorSizeSlider = document.getElementById('floor-size-slider');
    const floorSizeInput = document.getElementById('floor-size-input');
    if (floorSizeSlider && floorSizeInput) {
        floorSizeSlider.addEventListener('input', function() {
            floorSize = parseFloat(this.value);
            floorSizeInput.value = floorSize;
            updateDisplayControls();
        });
        floorSizeInput.addEventListener('input', function() {
            floorSize = parseFloat(this.value);
            floorSizeSlider.value = floorSize;
            updateDisplayControls();
        });
    }
    
    // 光照参数控制
    const ambientLightSlider = document.getElementById('ambient-light-slider');
    const ambientLightInput = document.getElementById('ambient-light-input');
    if (ambientLightSlider && ambientLightInput) {
        ambientLightSlider.addEventListener('input', function() {
            const value = parseFloat(this.value);
            ambientLightInput.value = value;
            if (ambientLight) {
                ambientLight.intensity = value;
            }
        });
        ambientLightInput.addEventListener('input', function() {
            const value = parseFloat(this.value);
            ambientLightSlider.value = value;
            if (ambientLight) {
                ambientLight.intensity = value;
            }
        });
    }
    
    const directionalLightSlider = document.getElementById('directional-light-slider');
    const directionalLightInput = document.getElementById('directional-light-input');
    if (directionalLightSlider && directionalLightInput) {
        directionalLightSlider.addEventListener('input', function() {
            const value = parseFloat(this.value);
            directionalLightInput.value = value;
            directionalLights.forEach(light => {
                if (light) light.intensity = value;
            });
        });
        directionalLightInput.addEventListener('input', function() {
            const value = parseFloat(this.value);
            directionalLightSlider.value = value;
            directionalLights.forEach(light => {
                if (light) light.intensity = value;
            });
        });
    }
    
    // 光照控制增强
    const ambientLightColorInput = document.getElementById('ambient-light-color');
    if (ambientLightColorInput) {
        ambientLightColorInput.addEventListener('input', function() {
            ambientLightColor = this.value;
            updateLighting();
        });
    }
    
    const lightPresets = document.getElementById('light-presets');
    if (lightPresets) {
        lightPresets.addEventListener('change', function() {
            const preset = this.value;
            
            // 获取相关控件
            const ambientLightSlider = document.getElementById('ambient-light-slider');
            const ambientLightInput = document.getElementById('ambient-light-input');
            const directionalLightSlider = document.getElementById('directional-light-slider');
            const directionalLightInput = document.getElementById('directional-light-input');
            const ambientLightColorInput = document.getElementById('ambient-light-color');
            
            // 应用光照预设
            switch (preset) {
                case 'day':
                    // 白天预设
                    ambientLightColor = '#ffffff';
                    directionalLightColors = ['#ffffff', '#ffffff', '#ffffff', '#ffffff'];
                    
                    // 更新光照强度
                    if (ambientLightSlider && ambientLightInput) {
                        ambientLightSlider.value = '1.0';
                        ambientLightInput.value = '1.0';
                        if (ambientLight) {
                            ambientLight.intensity = 1.0;
                        }
                    }
                    
                    if (directionalLightSlider && directionalLightInput) {
                        directionalLightSlider.value = '1.0';
                        directionalLightInput.value = '1.0';
                        directionalLights.forEach(light => {
                            if (light) light.intensity = 1.0;
                        });
                    }
                    break;
                
                case 'night':
                    // 夜晚预设
                    ambientLightColor = '#333366';
                    directionalLightColors = ['#666699', '#666699', '#000000', '#000000'];
                    
                    // 更新光照强度
                    if (ambientLightSlider && ambientLightInput) {
                        ambientLightSlider.value = '0.3';
                        ambientLightInput.value = '0.3';
                        if (ambientLight) {
                            ambientLight.intensity = 0.3;
                        }
                    }
                    
                    if (directionalLightSlider && directionalLightInput) {
                        directionalLightSlider.value = '0.5';
                        directionalLightInput.value = '0.5';
                        directionalLights.forEach(light => {
                            if (light) light.intensity = 0.5;
                        });
                    }
                    break;
                
                case 'indoor':
                    // 室内预设
                    ambientLightColor = '#ffffcc';
                    directionalLightColors = ['#ffffff', '#ffffcc', '#000000', '#000000'];
                    
                    // 更新光照强度
                    if (ambientLightSlider && ambientLightInput) {
                        ambientLightSlider.value = '0.8';
                        ambientLightInput.value = '0.8';
                        if (ambientLight) {
                            ambientLight.intensity = 0.8;
                        }
                    }
                    
                    if (directionalLightSlider && directionalLightInput) {
                        directionalLightSlider.value = '0.7';
                        directionalLightInput.value = '0.7';
                        directionalLights.forEach(light => {
                            if (light) light.intensity = 0.7;
                        });
                    }
                    break;
                
                case 'default':
                default:
                    // 默认预设
                    ambientLightColor = '#ffffff';
                    directionalLightColors = ['#ffffff', '#ffffff', '#ffffff', '#ffffff'];
                    
                    // 更新光照强度
                    if (ambientLightSlider && ambientLightInput) {
                        ambientLightSlider.value = '0.5';
                        ambientLightInput.value = '0.5';
                        if (ambientLight) {
                            ambientLight.intensity = 0.5;
                        }
                    }
                    
                    if (directionalLightSlider && directionalLightInput) {
                        directionalLightSlider.value = '0.8';
                        directionalLightInput.value = '0.8';
                        directionalLights.forEach(light => {
                            if (light) light.intensity = 0.8;
                        });
                    }
                    break;
            }
            
            // 更新颜色选择器
            if (ambientLightColorInput) {
                ambientLightColorInput.value = ambientLightColor;
            }
            
            // 更新方向光颜色选择器
            for (let i = 0; i < 4; i++) {
                const colorInput = document.getElementById(`directional-light-${i+1}-color`);
                if (colorInput && directionalLightColors[i]) {
                    colorInput.value = directionalLightColors[i];
                }
            }
            
            // 更新光照
            updateLighting();
        });
    }
    
    // 方向光颜色控制
    for (let i = 0; i < 4; i++) {
        const colorInput = document.getElementById(`directional-light-${i+1}-color`);
        if (colorInput) {
            colorInput.addEventListener('input', function(index) {
                return function() {
                    directionalLightColors[index] = this.value;
                    updateLighting();
                };
            }(i));
        }
    }
    
    // 材质属性控制
    const materialTypeSelect = document.getElementById('material-type');
    if (materialTypeSelect) {
        materialTypeSelect.addEventListener('change', function() {
            materialType = this.value;
            updateMaterials();
        });
    }
    
    const roughnessSlider = document.getElementById('roughness-slider');
    const roughnessInput = document.getElementById('roughness-input');
    if (roughnessSlider && roughnessInput) {
        roughnessSlider.addEventListener('input', function() {
            roughness = parseFloat(this.value);
            roughnessInput.value = roughness;
            updateMaterials();
        });
        roughnessInput.addEventListener('input', function() {
            roughness = parseFloat(this.value);
            roughnessSlider.value = roughness;
            updateMaterials();
        });
    }
    
    const metalnessSlider = document.getElementById('metalness-slider');
    const metalnessInput = document.getElementById('metalness-input');
    if (metalnessSlider && metalnessInput) {
        metalnessSlider.addEventListener('input', function() {
            metalness = parseFloat(this.value);
            metalnessInput.value = metalness;
            updateMaterials();
        });
        metalnessInput.addEventListener('input', function() {
            metalness = parseFloat(this.value);
            metalnessSlider.value = metalness;
            updateMaterials();
        });
    }
    
    const shininessSlider = document.getElementById('shininess-slider');
    const shininessInput = document.getElementById('shininess-input');
    if (shininessSlider && shininessInput) {
        shininessSlider.addEventListener('input', function() {
            shininess = parseFloat(this.value);
            shininessInput.value = shininess;
            updateMaterials();
        });
        shininessInput.addEventListener('input', function() {
            shininess = parseFloat(this.value);
            shininessSlider.value = shininess;
            updateMaterials();
        });
    }
    
    const emissiveColorInput = document.getElementById('emissive-color');
    if (emissiveColorInput) {
        emissiveColorInput.addEventListener('input', function() {
            emissiveColor = this.value;
            updateMaterials();
        });
    }
    
    const emissiveIntensitySlider = document.getElementById('emissive-intensity-slider');
    const emissiveIntensityInput = document.getElementById('emissive-intensity-input');
    if (emissiveIntensitySlider && emissiveIntensityInput) {
        emissiveIntensitySlider.addEventListener('input', function() {
            emissiveIntensity = parseFloat(this.value);
            emissiveIntensityInput.value = emissiveIntensity;
            updateMaterials();
        });
        emissiveIntensityInput.addEventListener('input', function() {
            emissiveIntensity = parseFloat(this.value);
            emissiveIntensitySlider.value = emissiveIntensity;
            updateMaterials();
        });
    }
    
    // 阴影控制增强
    const shadowMapResolutionSelect = document.getElementById('shadow-map-resolution');
    if (shadowMapResolutionSelect) {
        shadowMapResolutionSelect.addEventListener('change', function() {
            shadowMapResolution = parseInt(this.value);
            updateShadows();
        });
    }
    
    const shadowRadiusSlider = document.getElementById('shadow-radius-slider');
    const shadowRadiusInput = document.getElementById('shadow-radius-input');
    if (shadowRadiusSlider && shadowRadiusInput) {
        shadowRadiusSlider.addEventListener('input', function() {
            const value = parseFloat(this.value);
            shadowRadiusInput.value = value;
            directionalLights.forEach(light => {
                if (light) light.shadow.radius = value;
            });
        });
        shadowRadiusInput.addEventListener('input', function() {
            const value = parseFloat(this.value);
            shadowRadiusSlider.value = value;
            directionalLights.forEach(light => {
                if (light) light.shadow.radius = value;
            });
        });
    }
    
    const shadowBiasSlider = document.getElementById('shadow-bias-slider');
    const shadowBiasInput = document.getElementById('shadow-bias-input');
    if (shadowBiasSlider && shadowBiasInput) {
        shadowBiasSlider.addEventListener('input', function() {
            shadowBias = parseFloat(this.value);
            shadowBiasInput.value = shadowBias;
            updateShadows();
        });
        shadowBiasInput.addEventListener('input', function() {
            shadowBias = parseFloat(this.value);
            shadowBiasSlider.value = shadowBias;
            updateShadows();
        });
    }
    
    // 渲染质量控制
    const antialiasLevelSelect = document.getElementById('antialias-level');
    if (antialiasLevelSelect) {
        antialiasLevelSelect.addEventListener('change', function() {
            antialiasLevel = parseInt(this.value);
            updateRenderQuality();
        });
    }
    
    // 截图提示框开关
    const screenshotFrameToggle = document.getElementById('screenshot-frame-toggle');
    if (screenshotFrameToggle) {
        screenshotFrameToggle.addEventListener('change', function() {
            if (screenshotFrame) {
                screenshotFrame.style.display = this.checked ? 'block' : 'none';
            }
        });
    }
    
    // 截图预设控制
    const screenshotPresetSelect = document.getElementById('screenshot-preset');
    if (screenshotPresetSelect) {
        screenshotPresetSelect.addEventListener('change', function() {
            const preset = this.value;
            if (preset !== 'custom') {
                applyScreenshotPreset(preset);
            }
        });
    }
    
    // 截图参数控制
    const screenshotXInput = document.getElementById('screenshot-x');
    if (screenshotXInput) {
        screenshotXInput.addEventListener('input', function() {
            screenshotParams.x = parseInt(this.value) || 0;
            updateScreenshotFrame();
            // 当用户手动修改参数时，将预设设置为自定义
            if (screenshotPresetSelect) {
                screenshotPresetSelect.value = 'custom';
            }
        });
    }
    
    const screenshotYInput = document.getElementById('screenshot-y');
    if (screenshotYInput) {
        screenshotYInput.addEventListener('input', function() {
            screenshotParams.y = parseInt(this.value) || 0;
            updateScreenshotFrame();
            // 当用户手动修改参数时，将预设设置为自定义
            if (screenshotPresetSelect) {
                screenshotPresetSelect.value = 'custom';
            }
        });
    }
    
    const screenshotWidthInput = document.getElementById('screenshot-width');
    if (screenshotWidthInput) {
        screenshotWidthInput.addEventListener('input', function() {
            screenshotParams.width = parseInt(this.value) || 800;
            updateScreenshotFrame();
            // 当用户手动修改参数时，将预设设置为自定义
            if (screenshotPresetSelect) {
                screenshotPresetSelect.value = 'custom';
            }
        });
    }
    
    const screenshotHeightInput = document.getElementById('screenshot-height');
    if (screenshotHeightInput) {
        screenshotHeightInput.addEventListener('input', function() {
            screenshotParams.height = parseInt(this.value) || 600;
            updateScreenshotFrame();
            // 当用户手动修改参数时，将预设设置为自定义
            if (screenshotPresetSelect) {
                screenshotPresetSelect.value = 'custom';
            }
        });
    }
    
    const renderResolutionSlider = document.getElementById('render-resolution-slider');
    const renderResolutionInput = document.getElementById('render-resolution-input');
    if (renderResolutionSlider && renderResolutionInput) {
        renderResolutionSlider.addEventListener('input', function() {
            renderResolution = parseInt(this.value);
            renderResolutionInput.value = renderResolution;
            updateRenderQuality();
        });
        renderResolutionInput.addEventListener('input', function() {
            renderResolution = parseInt(this.value);
            renderResolutionSlider.value = renderResolution;
            updateRenderQuality();
        });
    }
    
    const bloomToggle = document.getElementById('bloom-toggle');
    if (bloomToggle) {
        bloomToggle.addEventListener('change', function() {
            bloomEnabled = this.checked;
            // Bloom效果的实现逻辑
        });
    }
}

// 重置相机位置到初始状态
function resetCameraPosition() {
    // 重置相机到初始位置
    camera.position.set(0, 10, 10);
    camera.lookAt(0, 0, 0);
    
    // 重置控制器状态
    if (controls) {
        controls.reset();
        controls.update();
    }
}

// 重置模型位置
function resetModelPosition() {
    if (currentModel) {
        // 重置模型的位置、旋转和缩放
        modelPosition = { ...initialModelPosition };
        modelRotation = { x: 0, y: 0, z: 0 };
        modelScale = 1;
        
        // 更新模型变换
        updateModelTransform();
        
        // 更新UI控件
        const modelScaleInput = document.getElementById('model-scale-input');
        const modelScaleSlider = document.getElementById('model-scale-slider');
        const modelRotationXInput = document.getElementById('model-rotation-x-input');
        const modelRotationXSlider = document.getElementById('model-rotation-x-slider');
        const modelRotationYInput = document.getElementById('model-rotation-y-input');
        const modelRotationYSlider = document.getElementById('model-rotation-y-slider');
        const modelRotationZInput = document.getElementById('model-rotation-z-input');
        const modelRotationZSlider = document.getElementById('model-rotation-z-slider');
        const modelPositionXInput = document.getElementById('model-position-x-input');
        const modelPositionXSlider = document.getElementById('model-position-x-slider');
        const modelPositionYInput = document.getElementById('model-position-y-input');
        const modelPositionYSlider = document.getElementById('model-position-y-slider');
        const modelPositionZInput = document.getElementById('model-position-z-input');
        const modelPositionZSlider = document.getElementById('model-position-z-slider');
        
        if (modelScaleInput) modelScaleInput.value = modelScale;
        if (modelScaleSlider) modelScaleSlider.value = modelScale;
        if (modelRotationXInput) modelRotationXInput.value = modelRotation.x;
        if (modelRotationXSlider) modelRotationXSlider.value = modelRotation.x;
        if (modelRotationYInput) modelRotationYInput.value = modelRotation.y;
        if (modelRotationYSlider) modelRotationYSlider.value = modelRotation.y;
        if (modelRotationZInput) modelRotationZInput.value = modelRotation.z;
        if (modelRotationZSlider) modelRotationZSlider.value = modelRotation.z;
        if (modelPositionXInput) modelPositionXInput.value = modelPosition.x;
        if (modelPositionXSlider) modelPositionXSlider.value = modelPosition.x;
        if (modelPositionYInput) modelPositionYInput.value = modelPosition.y;
        if (modelPositionYSlider) modelPositionYSlider.value = modelPosition.y;
        if (modelPositionZInput) modelPositionZInput.value = modelPosition.z;
        if (modelPositionZSlider) modelPositionZSlider.value = modelPosition.z;
    }
}

// 初始化白天/夜晚切换控制
function initDayNightControl() {
    const dayNightHandle = document.getElementById('day-night-handle');
    const dayNightLine = document.getElementById('day-night-line');
    const sunRaysContainer = document.getElementById('sun-rays');
    if (!dayNightHandle || !dayNightLine || !sunRaysContainer) return;
    
    let isDragging = false;
    let startX;
    let lineRect;
    let lineHalfWidth;
    let sunRays = [];
    const maxRays = 8; // 最大阳光射线数量
    
    // 创建阳光射线
    function createSunRays() {
        sunRaysContainer.innerHTML = '';
        sunRays = [];
        
        for (let i = 0; i < maxRays; i++) {
            const ray = document.createElement('div');
            ray.className = 'sun-ray';
            const angle = (i / maxRays) * Math.PI * 2;
            const radius = 15; // 距离圆心的半径，减小使圆点更靠近圆心
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            ray.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
            sunRaysContainer.appendChild(ray);
            sunRays.push(ray);
        }
    }
    
    // 更新阳光射线
    function updateSunRays(lightIntensity) {
        const visibleRays = Math.round(lightIntensity * maxRays);
        
        sunRays.forEach((ray, index) => {
            // 提取原始位置变换
            const originalTransform = ray.style.transform.replace(/scale\(.*?\)/, '').trim();
            
            if (index < visibleRays) {
                ray.style.opacity = '0.8';
                ray.style.transform = `${originalTransform} scale(1)`;
            } else {
                ray.style.opacity = '0';
                ray.style.transform = `${originalTransform} scale(0.5)`;
            }
        });
    }
    
    // 创建阳光射线
    createSunRays();
    
    // 添加CSS过渡效果，实现平滑移动
    dayNightHandle.style.transition = 'transform 0.3s ease';
    
    // 设置初始位置到横线中心
    lineRect = dayNightLine.getBoundingClientRect();
    lineHalfWidth = lineRect.width / 2;
    dayNightHandle.style.transform = `translateX(-50%)`;
    
    // 初始化阳光射线
    const initialLightIntensity = 0.5; // 初始强度为0.5
    updateSunRays(initialLightIntensity);
    
    // 初始化光照参数
    ambientLightColor = new THREE.Color().lerpColors(
        new THREE.Color(0x333366),  // 夜晚环境光
        new THREE.Color(0xffffff),  // 白天环境光
        initialLightIntensity
    );
    
    // 初始化方向光颜色
    directionalLightColors = [
        new THREE.Color().lerpColors(new THREE.Color(0x666699), new THREE.Color(0xffffff), initialLightIntensity),
        new THREE.Color().lerpColors(new THREE.Color(0x666699), new THREE.Color(0xffffff), initialLightIntensity),
        new THREE.Color().lerpColors(new THREE.Color(0x000000), new THREE.Color(0xffffff), initialLightIntensity),
        new THREE.Color().lerpColors(new THREE.Color(0x000000), new THREE.Color(0xffffff), initialLightIntensity)
    ];
    
    // 初始化场景背景
    scene.background = new THREE.Color().lerpColors(
        new THREE.Color(0x0a0a23),  // 夜晚背景
        new THREE.Color(0xf0f8ff),  // 白天背景
        initialLightIntensity
    );
    
    // 更新光照
    updateLighting();
    
    // 鼠标按下事件
    dayNightHandle.addEventListener('mousedown', function(e) {
        isDragging = true;
        startX = e.clientX;
        lineRect = dayNightLine.getBoundingClientRect();
        lineHalfWidth = lineRect.width / 2;
        // 暂时禁用过渡效果，使手柄跟随鼠标实时移动
        dayNightHandle.style.transition = 'none';
        e.preventDefault();
    });
    
    // 鼠标移动事件
    document.addEventListener('mousemove', function(e) {
        if (!isDragging || !lineRect) return;
        
        // 计算鼠标在横线上的相对位置（-1到1之间）
        const lineLeft = lineRect.left;
        const lineRight = lineRect.right;
        let relativeX = (e.clientX - (lineLeft + lineHalfWidth)) / lineHalfWidth;
        // 限制相对位置在-1到1之间
        relativeX = Math.max(-1, Math.min(1, relativeX));
        
        // 更新手柄位置，使其跟随鼠标移动
        const translateX = relativeX * lineHalfWidth;
        dayNightHandle.style.transform = `translateX(calc(-50% + ${translateX}px))`;
        
        // 计算光线强度因子（0到1之间）
        // 当relativeX = -1时，光线强度为0（夜晚）
        // 当relativeX = 1时，光线强度为1（白天）
        const lightIntensity = (relativeX + 1) / 2;
        
        // 更新阳光射线
        updateSunRays(lightIntensity);
        
        // 基于光线强度因子均匀调整光照参数
        ambientLightColor = new THREE.Color().lerpColors(
            new THREE.Color(0x333366),  // 夜晚环境光
            new THREE.Color(0xffffff),  // 白天环境光
            lightIntensity
        );
        
        // 更新方向光颜色
        directionalLightColors = [
            new THREE.Color().lerpColors(new THREE.Color(0x666699), new THREE.Color(0xffffff), lightIntensity),
            new THREE.Color().lerpColors(new THREE.Color(0x666699), new THREE.Color(0xffffff), lightIntensity),
            new THREE.Color().lerpColors(new THREE.Color(0x000000), new THREE.Color(0xffffff), lightIntensity),
            new THREE.Color().lerpColors(new THREE.Color(0x000000), new THREE.Color(0xffffff), lightIntensity)
        ];
        
        // 更新场景背景
        scene.background = new THREE.Color().lerpColors(
            new THREE.Color(0x0a0a23),  // 夜晚背景
            new THREE.Color(0xf0f8ff),  // 白天背景
            lightIntensity
        );
        
        // 更新光照
        updateLighting();
    });
    
    // 鼠标释放事件
    document.addEventListener('mouseup', function() {
        if (isDragging) {
            isDragging = false;
            // 重新启用过渡效果
            dayNightHandle.style.transition = 'transform 0.3s ease';
        }
    });
    
    // 鼠标离开事件
    document.addEventListener('mouseleave', function() {
        if (isDragging) {
            isDragging = false;
            // 重新启用过渡效果
            dayNightHandle.style.transition = 'transform 0.3s ease';
        }
    });
}

// 切换到白天模式
function switchToDayMode() {
    // 设置白天模式的光照参数
    ambientLightColor = 0xffffff;
    directionalLightColors = [0xffffff, 0xffffff, 0xffffff, 0xffffff];
    
    // 更新场景背景为浅蓝色
    scene.background = new THREE.Color(0xf0f8ff);
    
    // 更新手柄位置到最右侧
    const dayNightHandle = document.getElementById('day-night-handle');
    const dayNightLine = document.getElementById('day-night-line');
    if (dayNightHandle && dayNightLine) {
        const lineRect = dayNightLine.getBoundingClientRect();
        const translateX = lineRect.width / 2;
        dayNightHandle.style.transform = `translateX(calc(-50% + ${translateX}px))`;
    }
    
    // 更新光照
    updateLighting();
}

// 切换到夜晚模式
function switchToNightMode() {
    // 设置夜晚模式的光照参数
    ambientLightColor = 0x333366;
    directionalLightColors = [0x666699, 0x666699, 0x000000, 0x000000];
    
    // 更新场景背景为深蓝色
    scene.background = new THREE.Color(0x0a0a23);
    
    // 更新手柄位置到最左侧
    const dayNightHandle = document.getElementById('day-night-handle');
    const dayNightLine = document.getElementById('day-night-line');
    if (dayNightHandle && dayNightLine) {
        const lineRect = dayNightLine.getBoundingClientRect();
        const translateX = -lineRect.width / 2;
        dayNightHandle.style.transform = `translateX(calc(-50% + ${translateX}px))`;
    }
    
    // 更新光照
    updateLighting();
}

// 初始化应用
window.onload = function() {
    if (typeof THREE !== 'undefined') {
        generateTextures();
        initScene();
        loadDefaultModel();
        initResizableSidebars();
        initModelScaleControl();
        initAmbientLightControl();
        
        // 初始化白天/夜晚切换控制
        initDayNightControl();
        
        // 初始化贴图开关
        const textureToggle = document.getElementById('texture-toggle');
        if (textureToggle) {
            textureToggle.addEventListener('change', function() {
                if (this.checked) {
                    // 开启无贴图，使用纯色
                    applyTexture('none');
                } else {
                    // 关闭无贴图，恢复原始材质
                    applyTexture('original');
                }
            });
        }
        
        // 初始化贴图文件选择器
        const customTextureInput = document.getElementById('custom-texture-input');
        if (customTextureInput) {
            customTextureInput.addEventListener('change', async function(e) {
                const file = e.target.files[0];
                if (file) {
                    try {
                        // 更新文件名称显示
                        document.getElementById('selected-texture-file').textContent = file.name;
                        
                        // 加载纹理
                        const texture = await loadTextureFromFile(file);
                        textures.custom = texture;
                        
                        // 应用自定义纹理
                        applyTexture('custom');
                        
                        // 关闭无贴图开关
                        const textureToggle = document.getElementById('texture-toggle');
                        if (textureToggle) {
                            textureToggle.checked = false;
                        }
                    } catch (error) {
                        console.error('Failed to load custom texture:', error);
                        alert('加载自定义贴图失败，请重试');
                    }
                }
            });
        }
        
        // 初始化新增参数的事件监听器
        initNewParamsControls();
    } else {
        console.error('Three.js library failed to load');
        alert('Three.js library failed to load. Please check your internet connection and try again.');
    }
};

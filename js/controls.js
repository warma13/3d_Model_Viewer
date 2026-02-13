// 重置相机位置
function resetCamera() {
    if (camera && controls) {
        camera.position.set(5, 5, 5);
        camera.lookAt(0, 0, 0);
        controls.reset();
    }
}

// 切换线框模式
function toggleWireframe() {
    wireframeMode = !wireframeMode;
    
    if (currentModel) {
        currentModel.traverse(function(child) {
            if (child.isMesh) {
                child.material.wireframe = wireframeMode;
            }
        });
    }
}

// 更新按钮激活状态
function updateButtonState(buttonIndex, isActive) {
    const buttons = document.querySelectorAll('.icon-buttons button');
    if (buttons[buttonIndex]) {
        if (isActive) {
            buttons[buttonIndex].classList.add('active');
        } else {
            buttons[buttonIndex].classList.remove('active');
        }
    }
}

// 切换网格线显示
function toggleGrid() {
    if (gridHelper) {
        gridVisible = !gridVisible;
        gridHelper.visible = gridVisible;
        updateButtonState(0, gridVisible);
    }
}

// 切换坐标轴显示
function toggleAxes() {
    if (axesHelper) {
        axesVisible = !axesVisible;
        axesHelper.visible = axesVisible;
        updateButtonState(1, axesVisible);
    }
}

// 切换地板显示
function toggleFloor() {
    floorVisible = !floorVisible;
    if (floor) {
        floor.visible = floorVisible;
    }
    updateButtonState(2, floorVisible);
}

// 切换环境光显示
function toggleAmbientLight() {
    if (ambientLight) {
        ambientLightVisible = !ambientLightVisible;
        ambientLight.visible = ambientLightVisible;
        updateButtonState(3, ambientLightVisible);
    }
}

// 切换方向光显示
function toggleDirectionalLight() {
    directionalLightVisible = !directionalLightVisible;
    if (directionalLights && directionalLights.length > 0) {
        directionalLights.forEach(light => {
            light.visible = directionalLightVisible;
        });
    }
}

// 切换阴影显示
function toggleShadows() {
    if (renderer) {
        shadowsEnabled = !shadowsEnabled;
        renderer.shadowMap.enabled = shadowsEnabled;
        
        if (currentModel) {
            currentModel.traverse(function(child) {
                if (child.isMesh) {
                    child.castShadow = shadowsEnabled;
                    child.receiveShadow = shadowsEnabled;
                }
            });
        }
        
        if (floor) {
            floor.receiveShadow = shadowsEnabled;
        }
        
        if (directionalLights && directionalLights.length > 0) {
            directionalLights.forEach(light => {
                light.castShadow = shadowsEnabled;
            });
        }
    }
}

// 设置参数控制事件监听器
function setupParamControls() {
    // 初始化开关状态
    setTimeout(function() {
        // 初始化网格线开关
        const gridToggle = document.getElementById('grid-toggle');
        if (gridToggle) {
            gridToggle.checked = gridVisible;
        }
        
        // 初始化坐标轴开关
        const axesToggle = document.getElementById('axes-toggle');
        if (axesToggle) {
            axesToggle.checked = axesVisible;
        }
        
        // 初始化地板开关
        const floorToggle = document.getElementById('floor-toggle');
        if (floorToggle) {
            floorToggle.checked = floorVisible;
        }
        
        // 初始化环境光开关
        const ambientLightToggle = document.getElementById('ambient-light-toggle');
        if (ambientLightToggle) {
            ambientLightToggle.checked = ambientLightVisible;
        }
        
        // 初始化方向光开关
        for (let i = 0; i < 4; i++) {
            const toggleId = `directional-light-${i+1}-toggle`;
            const directionalLightToggle = document.getElementById(toggleId);
            if (directionalLightToggle) {
                directionalLightToggle.checked = directionalLights && directionalLights[i] ? directionalLights[i].visible : true;
            }
        }
        
        // 初始化阴影开关
        const shadowsToggle = document.getElementById('shadows-toggle');
        if (shadowsToggle) {
            shadowsToggle.checked = shadowsEnabled;
        }
        
        // 初始化线框模式复选框状态
        const wireframeCheckbox = document.getElementById('wireframe-checkbox');
        if (wireframeCheckbox) {
            wireframeCheckbox.checked = wireframeMode;
        }
    }, 100);
    
    // 环境光强度控制
    const ambientLightSlider = document.getElementById('ambient-light-slider');
    const ambientLightValue = document.getElementById('ambient-light-value');
    if (ambientLightSlider) {
        ambientLightSlider.addEventListener('input', function() {
            const intensity = parseFloat(this.value);
            if (ambientLight) {
                ambientLight.intensity = intensity;
                if (ambientLightValue) {
                    ambientLightValue.textContent = intensity.toFixed(1);
                }
            }
        });
    }
    
    // 方向光强度控制
    const directionalLightSlider = document.getElementById('directional-light-slider');
    const directionalLightValue = document.getElementById('directional-light-value');
    if (directionalLightSlider) {
        directionalLightSlider.addEventListener('input', function() {
            const intensity = parseFloat(this.value);
            if (directionalLights && directionalLights.length > 0) {
                directionalLights.forEach(light => {
                    light.intensity = intensity * 0.5; // 调整强度以匹配四个灯光的总强度
                });
                if (directionalLightValue) {
                    directionalLightValue.textContent = intensity.toFixed(1);
                }
            }
        });
    }
    
    // 模型颜色控制
    const modelColorPicker = document.getElementById('model-color-picker');
    if (modelColorPicker) {
        modelColorPicker.addEventListener('input', function() {
            const color = this.value;
            if (currentModel) {
                currentModel.traverse(function(child) {
                    if (child.isMesh) {
                        child.material.color.set(color);
                    }
                });
            }
        });
    }
    
    // 阴影半径控制
    const shadowRadiusSlider = document.getElementById('shadow-radius-slider');
    const shadowRadiusValue = document.getElementById('shadow-radius-value');
    if (shadowRadiusSlider) {
        shadowRadiusSlider.addEventListener('input', function() {
            const radius = parseFloat(this.value);
            if (directionalLights && directionalLights.length > 0) {
                directionalLights.forEach(light => {
                    light.shadow.radius = radius;
                    // 重置阴影映射，确保参数变化后阴影效果立即更新
                    if (light.shadow.map) {
                        light.shadow.map.dispose();
                    }
                });
                shadowRadiusValue.textContent = radius.toFixed(1);
                // 触发渲染更新
                if (renderer) {
                    renderer.clear();
                }
            }
        });
    }
    
    // 线框模式复选框控制
    const wireframeCheckbox = document.getElementById('wireframe-checkbox');
    if (wireframeCheckbox) {
        wireframeCheckbox.addEventListener('change', function() {
            wireframeMode = this.checked;
            
            if (currentModel) {
                currentModel.traverse(function(child) {
                    if (child.isMesh) {
                        child.material.wireframe = wireframeMode;
                    }
                });
            }
        });
    }
    
    // 贴图开关控制已移至main.js中初始化
    
    // 网格线开关控制
    const gridToggle = document.getElementById('grid-toggle');
    if (gridToggle) {
        gridToggle.addEventListener('change', function() {
            if (gridHelper) {
                gridVisible = this.checked;
                gridHelper.visible = gridVisible;
            }
        });
    }
    
    // 坐标轴开关控制
    const axesToggle = document.getElementById('axes-toggle');
    if (axesToggle) {
        axesToggle.addEventListener('change', function() {
            if (axesHelper) {
                axesVisible = this.checked;
                axesHelper.visible = axesVisible;
            }
        });
    }
    
    // 地板开关控制
    const floorToggle = document.getElementById('floor-toggle');
    if (floorToggle) {
        floorToggle.addEventListener('change', function() {
            floorVisible = this.checked;
            if (floor) {
                floor.visible = floorVisible;
            }
        });
    }
    
    // 环境光开关控制
    const ambientLightToggle = document.getElementById('ambient-light-toggle');
    if (ambientLightToggle) {
        ambientLightToggle.addEventListener('change', function() {
            if (ambientLight) {
                ambientLightVisible = this.checked;
                ambientLight.visible = ambientLightVisible;
            }
        });
    }
    
    // 方向光开关控制
    for (let i = 0; i < 4; i++) {
        const toggleId = `directional-light-${i+1}-toggle`;
        const directionalLightToggle = document.getElementById(toggleId);
        if (directionalLightToggle) {
            directionalLightToggle.addEventListener('change', function(index) {
                return function() {
                    if (directionalLights && directionalLights[index]) {
                        directionalLights[index].visible = this.checked;
                    }
                };
            }(i));
        }
    }
    
    // 阴影开关控制
    const shadowsToggle = document.getElementById('shadows-toggle');
    if (shadowsToggle) {
        shadowsToggle.addEventListener('change', function() {
            if (renderer) {
                shadowsEnabled = this.checked;
                renderer.shadowMap.enabled = shadowsEnabled;
                
                if (currentModel) {
                    currentModel.traverse(function(child) {
                        if (child.isMesh) {
                            child.castShadow = shadowsEnabled;
                            child.receiveShadow = shadowsEnabled;
                        }
                    });
                }
                
                if (floor) {
                    floor.receiveShadow = shadowsEnabled;
                }
            }
        });
    }
}

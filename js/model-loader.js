// 更新当前模型显示
function updateCurrentModelDisplay(modelName) {
    const currentModelDisplay = document.getElementById('current-model-display');
    if (currentModelDisplay) {
        currentModelDisplay.innerHTML = `<span>${modelName}</span>`;
    }
}

// 更新模型信息显示
function updateModelInfo(model, modelName) {
    if (!model) {
        // 重置信息显示
        document.getElementById('model-name').textContent = '未选择模型';
        document.getElementById('model-size').textContent = '-';
        document.getElementById('model-faces').textContent = '-';
        document.getElementById('model-vertices').textContent = '-';
        document.getElementById('model-edges').textContent = '-';
        document.getElementById('model-materials').textContent = '-';
        document.getElementById('model-textures').textContent = '-';
        return;
    }
    
    // 更新模型名称
    document.getElementById('model-name').textContent = modelName || '未知模型';
    
    // 计算模型大小
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const modelSize = `${size.x.toFixed(2)} × ${size.y.toFixed(2)} × ${size.z.toFixed(2)}`;
    document.getElementById('model-size').textContent = modelSize;
    
    // 计算面数、顶点数、边数
    let faceCount = 0;
    let vertexCount = 0;
    let edgeCount = 0;
    let materialCount = 0;
    let textureCount = 0;
    const materials = new Set();
    const textures = new Set();
    
    model.traverse(function(child) {
        if (child.isMesh) {
            // 计算几何体信息
            const geometry = child.geometry;
            if (geometry) {
                // 计算面数
                if (geometry.index !== null) {
                    faceCount += geometry.index.count / 3;
                } else {
                    faceCount += geometry.attributes.position.count / 3;
                }
                
                // 计算顶点数
                vertexCount += geometry.attributes.position.count;
                
                // 估算边数（简化计算）
                edgeCount += geometry.attributes.position.count / 2;
            }
            
            // 计算材质数量
            if (child.material) {
                materials.add(child.material.uuid);
                
                // 计算贴图数量
                if (child.material.map) textures.add(child.material.map.uuid);
                if (child.material.normalMap) textures.add(child.material.normalMap.uuid);
                if (child.material.roughnessMap) textures.add(child.material.roughnessMap.uuid);
                if (child.material.metalnessMap) textures.add(child.material.metalnessMap.uuid);
                if (child.material.aoMap) textures.add(child.material.aoMap.uuid);
                if (child.material.emissiveMap) textures.add(child.material.emissiveMap.uuid);
            }
        }
    });
    
    materialCount = materials.size;
    textureCount = textures.size;
    
    document.getElementById('model-faces').textContent = Math.round(faceCount);
    document.getElementById('model-vertices').textContent = vertexCount;
    document.getElementById('model-edges').textContent = Math.round(edgeCount);
    document.getElementById('model-materials').textContent = materialCount;
    document.getElementById('model-textures').textContent = textureCount;
    
    // 更新场景信息
    updateSceneInfo(model);
}

// 更新场景信息
function updateSceneInfo(model) {
    let objectCount = 0;
    let meshCount = 0;
    let lightCount = 0;
    
    scene.traverse(function(child) {
        objectCount++;
        if (child.isMesh) meshCount++;
        if (child.isLight) lightCount++;
    });
    
    // 计算场景边界
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const bounds = `${size.x.toFixed(2)} × ${size.y.toFixed(2)} × ${size.z.toFixed(2)}`;
    
    // 估算纹理内存使用
    let textureMemory = 0;
    const textures = new Set();
    scene.traverse(function(child) {
        if (child.isMesh && child.material) {
            if (child.material.map) textures.add(child.material.map);
            if (child.material.normalMap) textures.add(child.material.normalMap);
            if (child.material.roughnessMap) textures.add(child.material.roughnessMap);
            if (child.material.metalnessMap) textures.add(child.material.metalnessMap);
            if (child.material.aoMap) textures.add(child.material.aoMap);
            if (child.material.emissiveMap) textures.add(child.material.emissiveMap);
        }
    });
    
    textures.forEach(texture => {
        if (texture.image) {
            const width = texture.image.width;
            const height = texture.image.height;
            const channels = 4; // RGBA
            const bytesPerPixel = 4;
            textureMemory += width * height * channels * bytesPerPixel;
        }
    });
    
    const textureMemoryMB = (textureMemory / (1024 * 1024)).toFixed(2);
    
    // 更新场景信息显示
    const sceneObjectsElement = document.getElementById('scene-objects');
    const sceneMeshesElement = document.getElementById('scene-meshes');
    const sceneLightsElement = document.getElementById('scene-lights');
    const sceneBoundsElement = document.getElementById('scene-bounds');
    const textureMemoryElement = document.getElementById('texture-memory');
    
    if (sceneObjectsElement) sceneObjectsElement.textContent = objectCount;
    if (sceneMeshesElement) sceneMeshesElement.textContent = meshCount;
    if (sceneLightsElement) sceneLightsElement.textContent = lightCount;
    if (sceneBoundsElement) sceneBoundsElement.textContent = bounds;
    if (textureMemoryElement) textureMemoryElement.textContent = textureMemoryMB + ' MB';
}

// 重置贴图状态
function resetTextureState() {
    // 重置贴图开关
    const textureToggle = document.getElementById('texture-toggle');
    if (textureToggle) {
        textureToggle.checked = false;
    }
    
    // 重置文件名称显示
    document.getElementById('selected-texture-file').textContent = '未选择文件';
    
    // 重置当前贴图类型
    currentTexture = 'none';
    
    // 重置文件输入框
    const customTextureInput = document.getElementById('custom-texture-input');
    if (customTextureInput) {
        customTextureInput.value = '';
    }
    
    // 清空原始材质缓存
    if (typeof originalMaterials !== 'undefined') {
        originalMaterials.clear();
    }
}

// 显示加载图标
function showLoadingIndicator() {
    const loadingIndicator = document.getElementById('loading-indicator');
    if (loadingIndicator) {
        loadingIndicator.classList.add('show');
    }
}

// 隐藏加载图标
function hideLoadingIndicator() {
    const loadingIndicator = document.getElementById('loading-indicator');
    if (loadingIndicator) {
        loadingIndicator.classList.remove('show');
    }
}

// 加载默认模型
function loadDefaultModel() {
    // 显示加载图标
    showLoadingIndicator();
    
    // 移除当前模型
    if (currentModel) {
        scene.remove(currentModel);
        currentModel = null;
    }
    
    // 重置贴图状态
    resetTextureState();
    
    // 加载指定的GLB模型作为默认模型
    const loader = new THREE.GLTFLoader();
    const modelPath = 'lolita girl.glb';
    
    // 更新当前模型显示为加载中状态
    updateCurrentModelDisplay(`加载中: ${modelPath}`);
    
    loader.load(
        modelPath,
        function(gltf) {
            currentModel = gltf.scene;
            
            // 设置模型阴影属性
            currentModel.traverse(function(child) {
                if (child.isMesh) {
                    child.castShadow = shadowsEnabled;
                    child.receiveShadow = shadowsEnabled;
                }
            });
            
            scene.add(currentModel);
            
            // 自动调整相机位置以适应模型
            const box = new THREE.Box3().setFromObject(currentModel);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            
            currentModel.position.x = -center.x;
            currentModel.position.y = -center.y;
            currentModel.position.z = -center.z;
            
            // 保存模型的初始位置
            initialModelPosition = { x: currentModel.position.x, y: currentModel.position.y, z: currentModel.position.z };
            modelPosition = { ...initialModelPosition };
            
            const maxSize = Math.max(size.x, size.y, size.z);
            const distance = maxSize * 2;
            camera.position.set(0, distance, distance);
            camera.lookAt(0, 0, 0);
            
            // 调整地板位置到模型底部
            adjustFloorPosition();
            
            // 更新当前模型显示
            updateCurrentModelDisplay('lolita girl.glb');
            
            // 更新模型信息显示
            updateModelInfo(currentModel, 'lolita girl.glb');
            
            // 隐藏加载图标
            hideLoadingIndicator();
        },
        function(xhr) {
            const progress = Math.round((xhr.loaded / xhr.total) * 100);
            console.log(`加载中: ${progress}%`);
        },
        function(error) {
            console.error('加载默认模型错误:', error);
            updateCurrentModelDisplay('加载默认模型失败');
            
            // 加载失败时创建一个简单的立方体作为备用
            const geometry = new THREE.BoxGeometry(1, 1, 1);
            const material = new THREE.MeshStandardMaterial({ 
                color: 0x0077ff,
                wireframe: wireframeMode,
                side: THREE.FrontSide,
                shadowSide: THREE.BackSide
            });
            currentModel = new THREE.Mesh(geometry, material);
            currentModel.castShadow = shadowsEnabled;
            currentModel.receiveShadow = shadowsEnabled;
            scene.add(currentModel);
            
            updateCurrentModelDisplay('默认立方体模型');
            updateModelInfo(currentModel, '默认立方体模型');
            adjustFloorPosition();
            
            // 隐藏加载图标
            hideLoadingIndicator();
        }
    );
}

// 文件选择处理
function onFileSelected(event) {
    const file = event.target.files[0];
    if (!file) {
        console.log('未选择文件');
        return;
    }
    
    console.log('选择文件:', file.name);
    
    // 设置当前正在加载的模型文件
    currentLoadingFile = file;
    
    // 显示加载图标
    showLoadingIndicator();
    
    const fileName = file.name.toLowerCase();
    const fileExtension = fileName.split('.').pop();
    
    // 移除当前模型
    if (currentModel) {
        scene.remove(currentModel);
        currentModel = null;
    }
    
    // 重置贴图状态
    resetTextureState();
    
    // 更新当前模型显示为加载中状态
    updateCurrentModelDisplay(`加载中: ${file.name}`);
    
    // 根据文件类型选择加载器
    console.log('文件扩展名:', fileExtension);
    if (fileExtension === 'glb' || fileExtension === 'gltf') {
        console.log('加载GLTF/GLB模型');
        loadGLTFModel(file);
    } else if (fileExtension === 'obj') {
        console.log('加载OBJ模型');
        loadOBJModel(file);

    } else if (fileExtension === 'stl') {
        console.log('加载STL模型');
        loadSTLModel(file);
    } else if (fileExtension === 'ply') {
        console.log('加载PLY模型');
        loadPLYModel(file);
    } else if (fileExtension === '3ds') {
        console.log('加载3DS模型');
        load3DSModel(file);
    } else if (fileExtension === 'dae') {
        console.log('加载COLLADA模型');
        loadColladaModel(file);
    } else {
        console.log('不支持的文件格式:', fileExtension);
        updateCurrentModelDisplay('不支持的文件格式');
        // 隐藏加载图标
        hideLoadingIndicator();
    }
    
    // 重置文件输入框的值，确保下次选择同一文件时也能触发change事件
    event.target.value = '';
}

// 加载GLTF/GLB模型
function loadGLTFModel(file) {
    try {
        const loader = new THREE.GLTFLoader();
        const objectURL = URL.createObjectURL(file);
        
        loader.load(
            objectURL,
            function(gltf) {
                // 检查当前正在加载的文件是否与应该加载的文件匹配
                if (currentLoadingFile !== file) {
                    URL.revokeObjectURL(objectURL);
                    hideLoadingIndicator();
                    return;
                }
                
                currentModel = gltf.scene;
                
                // 设置模型阴影属性
                currentModel.traverse(function(child) {
                    if (child.isMesh) {
                        child.castShadow = shadowsEnabled;
                        child.receiveShadow = shadowsEnabled;
                    }
                });
                
                scene.add(currentModel);
                
                // 自动调整相机位置以适应模型
                const box = new THREE.Box3().setFromObject(currentModel);
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                
                currentModel.position.x = -center.x;
                currentModel.position.y = -center.y;
                currentModel.position.z = -center.z;
                
                // 保存模型的初始位置
                initialModelPosition = { x: currentModel.position.x, y: currentModel.position.y, z: currentModel.position.z };
                modelPosition = { ...initialModelPosition };
                
                const maxSize = Math.max(size.x, size.y, size.z);
                const distance = maxSize * 2;
                camera.position.set(0, distance, distance);
                camera.lookAt(0, 0, 0);
                
                // 调整地板位置到模型底部
                adjustFloorPosition();
                
                // 确保坐标轴辅助线位于模型中心
                if (typeof axesHelper !== 'undefined' && axesHelper) {
                    const worldPosition = new THREE.Vector3();
                    currentModel.getWorldPosition(worldPosition);
                    axesHelper.position.copy(worldPosition);
                }
                
                // 更新当前模型显示
                updateCurrentModelDisplay(file.name);
                
                // 更新模型信息显示
                updateModelInfo(currentModel, file.name);
                
                URL.revokeObjectURL(objectURL);
                
                // 隐藏加载图标
                hideLoadingIndicator();
            },
            function(xhr) {
                const progress = Math.round((xhr.loaded / xhr.total) * 100);
                console.log(`加载中: ${progress}%`);
            },
            function(error) {
                console.error('GLTF加载错误:', error);
                URL.revokeObjectURL(objectURL);
                
                // 隐藏加载图标
                hideLoadingIndicator();
            }
        );
    } catch (error) {
        console.error('GLTF加载异常:', error);
        
        // 隐藏加载图标
        hideLoadingIndicator();
    }
}

// 加载OBJ模型
function loadOBJModel(file) {
    try {
        const loader = new THREE.OBJLoader();
        const objectURL = URL.createObjectURL(file);
        
        loader.load(
            objectURL,
            function(obj) {
                // 检查当前正在加载的文件是否与应该加载的文件匹配
                if (currentLoadingFile !== file) {
                    URL.revokeObjectURL(objectURL);
                    hideLoadingIndicator();
                    return;
                }
                
                currentModel = obj;
                
                // 设置材质和阴影属性
                currentModel.traverse(function(child) {
                    if (child.isMesh) {
                        child.material = new THREE.MeshStandardMaterial({ 
                            color: 0x0077ff,
                            wireframe: wireframeMode,
                            // 优化材质阴影属性
                            side: THREE.FrontSide,
                            shadowSide: THREE.BackSide,
                            // 增加粗糙度，使阴影效果更明显
                            roughness: 0.5,
                            // 增加金属度，提高材质质感
                            metalness: 0.3
                        });
                        child.castShadow = shadowsEnabled;
                        child.receiveShadow = shadowsEnabled;
                    }
                });
                
                scene.add(currentModel);
                
                // 自动调整相机位置
                const box = new THREE.Box3().setFromObject(currentModel);
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                
                currentModel.position.x = -center.x;
                currentModel.position.y = -center.y;
                currentModel.position.z = -center.z;
                
                const maxSize = Math.max(size.x, size.y, size.z);
                const distance = maxSize * 2;
                camera.position.set(0, distance, distance);
                camera.lookAt(0, 0, 0);
                
                // 调整地板位置到模型底部
                adjustFloorPosition();
                
                // 确保坐标轴辅助线位于模型中心
                if (typeof axesHelper !== 'undefined' && axesHelper) {
                    const worldPosition = new THREE.Vector3();
                    currentModel.getWorldPosition(worldPosition);
                    axesHelper.position.copy(worldPosition);
                }
                
                // 更新当前模型显示
                updateCurrentModelDisplay(file.name);
                
                // 更新模型信息显示
                updateModelInfo(currentModel, file.name);
                
                URL.revokeObjectURL(objectURL);
                
                // 隐藏加载图标
                hideLoadingIndicator();
            },
            function(xhr) {
                const progress = Math.round((xhr.loaded / xhr.total) * 100);
                console.log(`加载中: ${progress}%`);
            },
            function(error) {
                console.error('OBJ加载错误:', error);
                URL.revokeObjectURL(objectURL);
                
                // 隐藏加载图标
                hideLoadingIndicator();
            }
        );
    } catch (error) {
        console.error('OBJ加载异常:', error);
        
        // 隐藏加载图标
        hideLoadingIndicator();
    }
}



// 调整地板位置到模型底部
function adjustFloorPosition() {
    if (!currentModel || !floor) return;
    
    // 计算模型的边界框
    const box = new THREE.Box3().setFromObject(currentModel);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    
    // 计算模型底部的Y坐标
    const modelBottomY = center.y - size.y / 2;
    
    // 调整地板位置，使其位于模型底部
    floor.position.y = modelBottomY - 0.01; // 稍微低于模型底部，避免Z-fighting
    
    // 同时调整网格位置，使其与地板保持一致
    if (gridHelper) {
        gridHelper.position.y = floor.position.y;
    }
    
    console.log('地板和网格位置已调整到模型底部:', floor.position.y);
}

// 加载STL模型
function loadSTLModel(file) {
    try {
        const loader = new THREE.STLLoader();
        const objectURL = URL.createObjectURL(file);
        
        loader.load(
            objectURL,
            function(geometry) {
                // 检查当前正在加载的文件是否与应该加载的文件匹配
                if (currentLoadingFile !== file) {
                    URL.revokeObjectURL(objectURL);
                    hideLoadingIndicator();
                    return;
                }
                
                const material = new THREE.MeshStandardMaterial({ 
                    color: 0x0077ff,
                    wireframe: wireframeMode,
                    side: THREE.FrontSide,
                    shadowSide: THREE.BackSide
                });
                currentModel = new THREE.Mesh(geometry, material);
                currentModel.castShadow = shadowsEnabled;
                currentModel.receiveShadow = shadowsEnabled;
                
                scene.add(currentModel);
                
                // 自动调整相机位置
                const box = new THREE.Box3().setFromObject(currentModel);
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                
                currentModel.position.x = -center.x;
                currentModel.position.y = -center.y;
                currentModel.position.z = -center.z;
                
                const maxSize = Math.max(size.x, size.y, size.z);
                const distance = maxSize * 2;
                camera.position.set(0, distance, distance);
                camera.lookAt(0, 0, 0);
                
                // 调整地板位置到模型底部
                adjustFloorPosition();
                
                // 确保坐标轴辅助线位于模型中心
                if (typeof axesHelper !== 'undefined' && axesHelper) {
                    const worldPosition = new THREE.Vector3();
                    currentModel.getWorldPosition(worldPosition);
                    axesHelper.position.copy(worldPosition);
                }
                
                // 更新当前模型显示
                updateCurrentModelDisplay(file.name);
                
                // 更新模型信息显示
                updateModelInfo(currentModel, file.name);
                
                URL.revokeObjectURL(objectURL);
                
                // 隐藏加载图标
                hideLoadingIndicator();
            },
            function(xhr) {
                const progress = Math.round((xhr.loaded / xhr.total) * 100);
                console.log(`加载中: ${progress}%`);
            },
            function(error) {
                console.error('STL加载错误:', error);
                URL.revokeObjectURL(objectURL);
                
                // 隐藏加载图标
                hideLoadingIndicator();
            }
        );
    } catch (error) {
        console.error('STL加载异常:', error);
        
        // 隐藏加载图标
        hideLoadingIndicator();
    }
}

// 加载PLY模型
function loadPLYModel(file) {
    try {
        const loader = new THREE.PLYLoader();
        const objectURL = URL.createObjectURL(file);
        
        loader.load(
            objectURL,
            function(geometry) {
                // 检查当前正在加载的文件是否与应该加载的文件匹配
                if (currentLoadingFile !== file) {
                    URL.revokeObjectURL(objectURL);
                    hideLoadingIndicator();
                    return;
                }
                
                const material = new THREE.MeshStandardMaterial({ 
                    color: 0x0077ff,
                    wireframe: wireframeMode,
                    side: THREE.FrontSide,
                    shadowSide: THREE.BackSide
                });
                currentModel = new THREE.Mesh(geometry, material);
                currentModel.castShadow = shadowsEnabled;
                currentModel.receiveShadow = shadowsEnabled;
                
                scene.add(currentModel);
                
                // 自动调整相机位置
                const box = new THREE.Box3().setFromObject(currentModel);
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                
                currentModel.position.x = -center.x;
                currentModel.position.y = -center.y;
                currentModel.position.z = -center.z;
                
                const maxSize = Math.max(size.x, size.y, size.z);
                const distance = maxSize * 2;
                camera.position.set(0, distance, distance);
                camera.lookAt(0, 0, 0);
                
                // 调整地板位置到模型底部
                adjustFloorPosition();
                
                // 确保坐标轴辅助线位于模型中心
                if (typeof axesHelper !== 'undefined' && axesHelper) {
                    const worldPosition = new THREE.Vector3();
                    currentModel.getWorldPosition(worldPosition);
                    axesHelper.position.copy(worldPosition);
                }
                
                // 更新当前模型显示
                updateCurrentModelDisplay(file.name);
                
                // 更新模型信息显示
                updateModelInfo(currentModel, file.name);
                
                URL.revokeObjectURL(objectURL);
                
                // 隐藏加载图标
                hideLoadingIndicator();
            },
            function(xhr) {
                const progress = Math.round((xhr.loaded / xhr.total) * 100);
                console.log(`加载中: ${progress}%`);
            },
            function(error) {
                console.error('PLY加载错误:', error);
                URL.revokeObjectURL(objectURL);
                
                // 隐藏加载图标
                hideLoadingIndicator();
            }
        );
    } catch (error) {
        console.error('PLY加载异常:', error);
        
        // 隐藏加载图标
        hideLoadingIndicator();
    }
}

// 加载3DS模型
function load3DSModel(file) {
    try {
        const loader = new THREE.TDSLoader();
        const objectURL = URL.createObjectURL(file);
        
        loader.load(
            objectURL,
            function(object) {
                // 检查当前正在加载的文件是否与应该加载的文件匹配
                if (currentLoadingFile !== file) {
                    URL.revokeObjectURL(objectURL);
                    hideLoadingIndicator();
                    return;
                }
                
                currentModel = object;
                
                // 设置模型阴影属性
                currentModel.traverse(function(child) {
                    if (child.isMesh) {
                        child.castShadow = shadowsEnabled;
                        child.receiveShadow = shadowsEnabled;
                    }
                });
                
                scene.add(currentModel);
                
                // 自动调整相机位置
                const box = new THREE.Box3().setFromObject(currentModel);
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                
                currentModel.position.x = -center.x;
                currentModel.position.y = -center.y;
                currentModel.position.z = -center.z;
                
                const maxSize = Math.max(size.x, size.y, size.z);
                const distance = maxSize * 2;
                camera.position.set(0, distance, distance);
                camera.lookAt(0, 0, 0);
                
                // 调整地板位置到模型底部
                adjustFloorPosition();
                
                // 确保坐标轴辅助线位于模型中心
                if (typeof axesHelper !== 'undefined' && axesHelper) {
                    const worldPosition = new THREE.Vector3();
                    currentModel.getWorldPosition(worldPosition);
                    axesHelper.position.copy(worldPosition);
                }
                
                // 更新当前模型显示
                updateCurrentModelDisplay(file.name);
                
                // 更新模型信息显示
                updateModelInfo(currentModel, file.name);
                
                URL.revokeObjectURL(objectURL);
                
                // 隐藏加载图标
                hideLoadingIndicator();
            },
            function(xhr) {
                const progress = Math.round((xhr.loaded / xhr.total) * 100);
                console.log(`加载中: ${progress}%`);
            },
            function(error) {
                console.error('3DS加载错误:', error);
                URL.revokeObjectURL(objectURL);
                
                // 隐藏加载图标
                hideLoadingIndicator();
            }
        );
    } catch (error) {
        console.error('3DS加载异常:', error);
        
        // 隐藏加载图标
        hideLoadingIndicator();
    }
}

// 加载COLLADA模型
function loadColladaModel(file) {
    try {
        const loader = new THREE.ColladaLoader();
        const objectURL = URL.createObjectURL(file);
        
        loader.load(
            objectURL,
            function(collada) {
                // 检查当前正在加载的文件是否与应该加载的文件匹配
                if (currentLoadingFile !== file) {
                    URL.revokeObjectURL(objectURL);
                    hideLoadingIndicator();
                    return;
                }
                
                currentModel = collada.scene;
                
                // 设置模型阴影属性
                currentModel.traverse(function(child) {
                    if (child.isMesh) {
                        child.castShadow = shadowsEnabled;
                        child.receiveShadow = shadowsEnabled;
                    }
                });
                
                scene.add(currentModel);
                
                // 自动调整相机位置
                const box = new THREE.Box3().setFromObject(currentModel);
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                
                currentModel.position.x = -center.x;
                currentModel.position.y = -center.y;
                currentModel.position.z = -center.z;
                
                const maxSize = Math.max(size.x, size.y, size.z);
                const distance = maxSize * 2;
                camera.position.set(0, distance, distance);
                camera.lookAt(0, 0, 0);
                
                // 调整地板位置到模型底部
                adjustFloorPosition();
                
                // 确保坐标轴辅助线位于模型中心
                if (typeof axesHelper !== 'undefined' && axesHelper) {
                    const worldPosition = new THREE.Vector3();
                    currentModel.getWorldPosition(worldPosition);
                    axesHelper.position.copy(worldPosition);
                }
                
                // 更新当前模型显示
                updateCurrentModelDisplay(file.name);
                
                // 更新模型信息显示
                updateModelInfo(currentModel, file.name);
                
                URL.revokeObjectURL(objectURL);
                
                // 隐藏加载图标
                hideLoadingIndicator();
            },
            function(xhr) {
                const progress = Math.round((xhr.loaded / xhr.total) * 100);
                console.log(`加载中: ${progress}%`);
            },
            function(error) {
                console.error('COLLADA加载错误:', error);
                URL.revokeObjectURL(objectURL);
                
                // 隐藏加载图标
                hideLoadingIndicator();
            }
        );
    } catch (error) {
        console.error('COLLADA加载异常:', error);
        
        // 隐藏加载图标
        hideLoadingIndicator();
    }
}






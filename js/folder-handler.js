// 文件夹选择处理
function onFolderSelected(event) {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    
    const modelList = document.getElementById('model-list');
    modelList.innerHTML = '';
    
    // 过滤出3D模型文件
    const modelFiles = Array.from(files).filter(file => {
        const extension = file.name.toLowerCase().split('.').pop();
        return ['glb', 'gltf', 'obj', 'stl', 'ply', '3ds', 'dae'].includes(extension);
    });
    
    if (modelFiles.length === 0) {
        modelList.innerHTML = '<li>所选文件夹中没有找到3D模型文件</li>';
        return;
    }
    
    // 构建文件夹树结构
    const folderTree = {};
    
    // 首先构建所有文件夹路径
    modelFiles.forEach(file => {
        const relativePath = file.webkitRelativePath || file.name;
        const pathParts = relativePath.split('/');
        const fileName = pathParts.pop();
        
        // 构建路径层次
        let currentPath = '';
        let currentLevel = folderTree;
        
        pathParts.forEach((part, index) => {
            if (!currentLevel[part]) {
                currentLevel[part] = {
                    _files: [],
                    _folders: {}
                };
            }
            
            currentPath = pathParts.slice(0, index + 1).join('/');
            currentLevel = currentLevel[part]._folders;
        });
        
        // 添加文件到最后一个文件夹
        if (pathParts.length === 0) {
            // 根目录文件
            if (!folderTree._files) {
                folderTree._files = [];
            }
            folderTree._files.push({ file, fileName, relativePath });
        } else {
            // 子文件夹文件
            let targetFolder = folderTree;
            pathParts.forEach(part => {
                targetFolder = targetFolder[part]._folders;
            });
            
            if (!targetFolder._files) {
                targetFolder._files = [];
            }
            targetFolder._files.push({ file, fileName, relativePath });
        }
    });
    
    // 递归创建可展开的嵌套列表
    function createExpandableList(parentElement, tree, path = '', level = 0) {
        // 先添加文件
        if (tree._files) {
            tree._files.forEach(item => {
                const listItem = document.createElement('li');
                
                // 添加缩进以显示嵌套层级
                if (level > 0) {
                    listItem.style.paddingLeft = `${level * 20}px`;
                }
                
                listItem.textContent = item.fileName;
                listItem.title = item.relativePath; // 添加title属性，鼠标悬浮时显示完整路径
                listItem.dataset.filePath = item.relativePath;
                
                listItem.addEventListener('click', function() {
                    // 移除其他项的active类
                    modelList.querySelectorAll('li').forEach(el => el.classList.remove('active'));
                    // 添加当前项的active类
                    this.classList.add('active');
                    // 加载选中的模型
                    loadModelFromList(item.file);
                });
                
                parentElement.appendChild(listItem);
            });
        }
        
        // 处理子文件夹
        Object.keys(tree).forEach(folderName => {
            if (folderName !== '_files' && folderName !== '_folders') {
                const folderPath = path ? `${path}/${folderName}` : folderName;
                const folderData = tree[folderName];
                
                // 创建文件夹容器
                const folderContainer = document.createElement('div');
                folderContainer.style.marginBottom = '5px';
                
                // 创建文件夹标题
                const folderTitle = document.createElement('li');
                folderTitle.innerHTML = `<span class="folder-icon">▼</span> 📁 ${folderName}`;
                folderTitle.style.fontWeight = 'bold';
                folderTitle.style.color = '#0077ff';
                folderTitle.style.paddingTop = '5px';
                folderTitle.style.paddingBottom = '5px';
                folderTitle.style.cursor = 'pointer';
                folderTitle.style.userSelect = 'none';
                
                // 添加缩进以显示嵌套层级
                if (level > 0) {
                    folderTitle.style.paddingLeft = `${level * 20}px`;
                }
                
                // 创建文件夹内容容器
                const folderContent = document.createElement('div');
                folderContent.style.display = 'block'; // 默认展开
                
                // 添加点击事件，实现展开/收起
                folderTitle.addEventListener('click', function() {
                    const isExpanded = folderContent.style.display === 'block';
                    
                    // 切换展开/收起状态
                    if (isExpanded) {
                        folderContent.style.display = 'none';
                        this.querySelector('.folder-icon').textContent = '▶';
                    } else {
                        folderContent.style.display = 'block';
                        this.querySelector('.folder-icon').textContent = '▼';
                    }
                });
                
                // 添加到容器
                parentElement.appendChild(folderTitle);
                parentElement.appendChild(folderContent);
                
                // 递归处理子文件夹
                createExpandableList(folderContent, folderData._folders, folderPath, level + 1);
            }
        });
    }
    
    // 创建可展开的列表
    createExpandableList(modelList, folderTree);
    
    // 强制浏览器重排，确保模型列表高度自适应
    setTimeout(() => {
        const sectionContent = modelList.closest('.section-content');
        if (sectionContent) {
            // 强制重排
            sectionContent.style.display = 'none';
            sectionContent.offsetHeight; // 触发重排
            sectionContent.style.display = '';
            
            // 确保内容能够完全显示
            sectionContent.style.maxHeight = 'none';
            sectionContent.style.overflow = 'visible';
        }
    }, 100);
}

// 跟踪当前正在加载的模型文件
let currentLoadingFile = null;

// 从列表中加载模型
function loadModelFromList(file) {
    const fileName = file.name.toLowerCase();
    const fileExtension = fileName.split('.').pop();
    
    // 设置当前正在加载的模型文件
    currentLoadingFile = file;
    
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
    if (fileExtension === 'glb' || fileExtension === 'gltf') {
        loadGLTFModel(file);
    } else if (fileExtension === 'obj') {
        loadOBJModel(file);
    } else if (fileExtension === 'stl') {
        loadSTLModel(file);
    } else if (fileExtension === 'ply') {
        loadPLYModel(file);
    } else if (fileExtension === '3ds') {
        load3DSModel(file);
    } else if (fileExtension === 'dae') {
        loadColladaModel(file);
    }
}

// 页面加载完成后初始化
window.addEventListener('load', function() {
    // 初始化代码（如果需要）
});

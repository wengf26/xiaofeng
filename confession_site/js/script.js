/**
 * To 小芳 - 完整版逻辑 (22屏 + 视差 + 互动)
 */
const app = {
    currentScene: 0,
    totalScenes: 22,
    scenes: [],
    bgMusic1: null,
    bgMusic2: null,
    currentTrack: 1, // 1 or 2
    isPlaying: false,
    
    // 状态标记
    flags: {
        cardsFlipped: 0,
        wishesMade: 0,
        timelineDone: false,
        quizDone: false
    },

    init: function() {
        this.scenes = document.querySelectorAll('.scene');
        // 初始化：除了第0屏，其他全部隐藏 display:none
        this.scenes.forEach((scene, idx) => {
            if (idx !== 0) scene.style.display = 'none';
        });

        this.bgMusic1 = document.getElementById('bgm-1');
        this.bgMusic2 = document.getElementById('bgm-2');
        
        // Debug: 检查元素是否存在
        if (!this.bgMusic1 || !this.bgMusic2) {
            console.error("❌ 音频元素未找到！请检查 HTML id='bgm-1/2'");
        } else {
            console.log("✅ 音频元素已加载", this.bgMusic1.src, this.bgMusic2.src);
        }
        
        this.initStarfield();
        this.initShootingStars();
        this.initParallax(); // 启动视差
        this.initLoading();  // 启动Loading (新增)
        this.initMouseTrail(); // 启动鼠标拖尾 (新增)
        
        // 显式绑定卡片翻转事件 (修复翻不开的问题)
        const cards = document.querySelectorAll('.flip-card');
        cards.forEach(card => {
            card.onclick = (e) => {
                // 防止冒泡或其他干扰
                e.stopPropagation();
                this.flipCard(card);
            };
        });
        
        // 初始化打字机文本
        this.typewriterText = "阳光落在你肩上，我第一次学会了分心。\n连空气里的尘埃，都仿佛在跳舞。";

        // 【关键修复】添加全局一次性点击预热，解决自动播放限制
        const warmUpAudio = () => {
            console.log("👆 用户交互检测：尝试预热音频...");
            
            // 如果已经正式开播了，就别捣乱了
            if (this.forcePlaying) return;

            // 尝试轻触一下两个音频，获取播放权限
            this.bgMusic1.load();
            this.bgMusic2.load();
            
            // 尝试播放一瞬间然后暂停（更强的解锁方式）
            const unlock = (audio) => {
                if (this.forcePlaying) return; // 二次检查
                
                const promise = audio.play();
                if (promise !== undefined) {
                    promise.then(() => {
                        // 只有在没有强制播放时才暂停
                        if (!this.forcePlaying) {
                            audio.pause();
                            console.log("🔓 音频解锁成功 (已暂停等待)");
                        } else {
                            console.log("🔓 音频解锁成功 (保持播放)");
                        }
                    }).catch(error => {
                        console.warn("⚠️ 预热播放被拦截", error);
                    });
                }
            };
            
            // 对两个音频都尝试解锁
            // unlock(this.bgMusic1); // 暂时只load，避免此时就有声音
            // unlock(this.bgMusic2);
            
            // 仅移除监听
            document.removeEventListener('click', warmUpAudio);
            document.removeEventListener('touchstart', warmUpAudio);
        };
        document.addEventListener('click', warmUpAudio);
        document.addEventListener('touchstart', warmUpAudio);
    },

    startJourney: function() {
        // 开始播放音轨1
        this.playTrack(1);
        this.nextScene();
    },

    nextScene: function() {
        // 1. 处理旧场景
        const oldScene = this.scenes[this.currentScene];
        if (oldScene) {
            oldScene.classList.remove('active');
            // 等待淡出动画(0.8s)结束后，彻底隐藏
            setTimeout(() => {
                oldScene.style.display = 'none';
            }, 800);
        }
        
        this.currentScene++;
        
        // 2. 显示新场景
        if (this.scenes[this.currentScene]) {
            const newScene = this.scenes[this.currentScene];
            
            // 先把 display 拿回来，准备进场
            newScene.style.display = 'flex';
            // 强制重绘，否则 display:none -> flex 的瞬间加 active 可能没动画
            void newScene.offsetWidth; 
            
            // 稍作延迟，确保过渡平滑
            setTimeout(() => {
                newScene.classList.add('active');
                this.handleSceneEnter(this.currentScene);
            }, 50);
        }
    },

    // === 场景进入时的特殊处理 ===
    handleSceneEnter: function(index) {
        // 场景2：打字机
        if (index === 2) {
            this.typeText('tw-2', this.typewriterText);
        }

        // 场景3：目光停驻 (慢场景保底)
        if (index === 3) {
            // 自动保底：5秒后显示按钮，防止卡死
            setTimeout(() => {
                const btn = document.querySelector('#scene-3 .btn-next');
                if (btn) {
                    btn.classList.remove('hidden');
                    btn.style.opacity = 1;
                    // 如果原本没有hidden类，这句也不影响；
                    // 但如果是为了通过透明度渐显，可以在CSS中预设 opacity:0 并在此处修改
                } else {
                    // 如果HTML里没写按钮，动态插一个（虽然模板里应该有）
                    const container = document.querySelector('#scene-3 .content-layer');
                    if (container && !container.querySelector('.btn-next')) {
                        const newBtn = document.createElement('button');
                        newBtn.className = 'btn-next fade-in';
                        newBtn.innerText = '继续';
                        newBtn.onclick = () => app.nextScene();
                        container.appendChild(newBtn);
                    }
                }
            }, 5000);
        }
        
        // 场景4：聊天模拟
        if (index === 4) {
            this.simulateChat();
        }

        // 场景6：学会不打扰 (慢场景修复)
        if (index === 6) {
            setTimeout(() => {
                this.showBtn(6);
            }, 3000);
        }
        
        // 场景7：卡片自动翻转
        if (index === 7) {
            const cards = document.querySelectorAll('#scene-7 .flip-card');
            // 修改提示文案
            const hint = document.getElementById('card-hint');
            if (hint) hint.innerText = "（正在打开关于你的记忆...）";

            // 自动翻牌序列
            if (cards.length >= 3) {
                setTimeout(() => this.flipCard(cards[0]), 1000);
                setTimeout(() => this.flipCard(cards[1]), 4000);
                setTimeout(() => {
                    this.flipCard(cards[2]);
                    if (hint) hint.innerText = "（已收藏美好）";
                }, 7000);
            }
        }

        // 场景8：点滴收藏2 (慢场景修复)
        if (index === 8) {
            setTimeout(() => {
                this.showBtn(8);
            }, 3000);
        }

        // 场景19：合照墙 (慢场景修复)
        if (index === 19) {
            setTimeout(() => {
                this.showBtn(19);
            }, 4000);
        }

        // 场景12：极光转场 + 切换主题
        if (index === 12) {
            this.triggerAuroraTransition();
            // 切换BGM到第2首
            this.switchTrack(2);
            // 开启花瓣雨 (新增)
            setTimeout(() => this.startPetalRain(), 2000);
            // 开启萤火虫 (新增)
            setTimeout(() => this.startFireflies(), 2500);
        }

        // 场景18：尾声彩蛋
        if (index === 18) {
            this.initConstellation();
        }
    },

    // === 辅助：显示按钮 ===
    showBtn: function(sceneIdx) {
        const scene = document.getElementById(`scene-${sceneIdx}`);
        if (!scene) return;
        
        // 尝试找现有的 btn-next
        let btn = scene.querySelector('.btn-next');
        if (btn) {
            btn.classList.remove('hidden');
            btn.style.opacity = 1;
            btn.style.display = 'inline-block'; // 强制显示
            btn.style.pointerEvents = 'auto';   // 确保可点
        } else {
            // 如果没有，动态创建一个插进去
            const container = scene.querySelector('.content-layer') || scene;
            const newBtn = document.createElement('button');
            newBtn.className = 'btn-next fade-in';
            newBtn.innerText = '继续';
            newBtn.style.position = 'relative'; // 确保层级正确
            newBtn.style.zIndex = '100';        // 提高层级
            newBtn.onclick = () => app.nextScene();
            container.appendChild(newBtn);
        }
    },

    // === 视差系统 ===
    initParallax: function() {
        // 桌面鼠标视差
        document.addEventListener('mousemove', (e) => {
            const x = (window.innerWidth - e.pageX * 2) / 100;
            const y = (window.innerHeight - e.pageY * 2) / 100;

            // 仅对当前激活场景的 layer 生效
            const activeScene = document.querySelector('.scene.active');
            if (!activeScene) return;
            
            const layers = activeScene.querySelectorAll('.layer');
            layers.forEach(layer => {
                const depth = layer.getAttribute('data-depth') || 0.05;
                const moveX = x * depth * 20; // 放大系数
                const moveY = y * depth * 20;
                layer.style.transform = `translate(${moveX}px, ${moveY}px)`;
            });
            
            // 全局背景层（如星空）例外，始终动
            const bgLayer = document.getElementById('parallax-bg');
            if (bgLayer) {
                bgLayer.style.transform = `translate(${x * 0.4}px, ${y * 0.4}px)`;
            }
        });
        
        // 移动端重力视差 (需授权，此处简化处理)
        // 实际部署建议加 DeviceOrientation 监听
    },

    // === 互动逻辑 ===

    // 场景2：打字机
    typeText: function(id, text) {
        const el = document.getElementById(id);
        el.innerHTML = '';
        let i = 0;
        const timer = setInterval(() => {
            if (i < text.length) {
                el.innerHTML += text.charAt(i) === '\n' ? '<br>' : text.charAt(i);
                i++;
            } else {
                clearInterval(timer);
            }
        }, 100);
    },

    // 场景4：聊天模拟
    simulateChat: function() {
        const input = document.getElementById('chat-typing');
        const text = "在吗？";
        let i = 0;
        
        // 打字
        const type = setInterval(() => {
            if (i < text.length) {
                input.innerText += text.charAt(i);
                i++;
            } else {
                clearInterval(type);
                // 发送
                setTimeout(() => {
                    input.innerText = '';
                    document.getElementById('chat-sent').classList.remove('hidden');
                    // 显示按钮
                    setTimeout(() => {
                        document.getElementById('btn-4').classList.remove('hidden');
                    }, 1000);
                }, 800);
            }
        }, 200);
    },

    // 场景7：翻卡片
    flipCard: function(el) {
        // 允许翻转动画
        el.classList.add('flipped');
        
        // 计数逻辑（通过 dataset 防止重复计数）
        if (!el.dataset.counted) {
            this.flags.cardsFlipped++;
            el.dataset.counted = "true";
            
            // 翻满3张解锁
            if (this.flags.cardsFlipped >= 3) {
                document.querySelector('.slot-1').classList.add('earned'); // 点亮星章
                document.getElementById('card-hint').innerText = "（已收藏美好）";
                
                // 延迟显示按钮，给翻转动画一点时间
                setTimeout(() => {
                    document.getElementById('btn-7').classList.remove('hidden');
                }, 600);
            }
        }
    },

    // 场景9：许愿 (含长按彩蛋)
    initScene9: function() {
        const scene = document.getElementById('scene-9');
        let pressTimer;

        scene.addEventListener('click', () => {
            this.createShootingStar(true); // 强制生成流星
            this.flags.wishesMade++;
            document.getElementById('wish-counter').innerText = `${this.flags.wishesMade} / 3`;
            
            if (this.flags.wishesMade >= 3) {
                document.querySelector('.slot-2').classList.add('earned');
                document.getElementById('btn-9').classList.remove('hidden');
            }
        });

        // 长按逻辑
        scene.addEventListener('mousedown', () => {
            pressTimer = setTimeout(() => {
                document.getElementById('hidden-msg-9').style.opacity = 1;
            }, 2000);
        });
        scene.addEventListener('mouseup', () => clearTimeout(pressTimer));
    },

    // 场景10：选择题
    quizAnswer: function(btn) {
        const feedback = document.getElementById('quiz-feedback');
        feedback.innerText = "其实哪天都不重要，重要的是遇见了你。✨";
        feedback.classList.remove('hidden');
        document.getElementById('btn-10').classList.remove('hidden');
    },

    // 场景11：时间轴
    checkTimeline: function(input) {
        if (input.value > 90 && !this.flags.timelineDone) {
            this.flags.timelineDone = true;
            document.querySelector('.slot-3').classList.add('earned');
            document.getElementById('btn-11').classList.remove('hidden');
        }
    },

    // 场景12：极光转场 (A -> C)
    triggerAuroraTransition: function() {
        const aurora = document.getElementById('aurora-layer');
        aurora.style.opacity = 1;
        
        // 1.5秒后切主题
        setTimeout(() => {
            document.body.classList.remove('theme-a');
            document.body.classList.add('theme-c');
        }, 1000);
        
        // 3秒后淡出极光
        setTimeout(() => {
            aurora.style.opacity = 0;
            this.nextScene(); // 自动进下一页
        }, 3000);
    },

    // 场景14：签名
    signName: function() {
        document.querySelector('.sign-hint').style.display = 'none';
        document.getElementById('sign-svg').classList.remove('hidden');
        
        setTimeout(() => {
            document.getElementById('btn-14').classList.remove('hidden');
        }, 2000);
    },

    // 场景16：送花彩蛋
    initFlowerEgg: function() {
        document.getElementById('scene-16').addEventListener('dblclick', () => {
            document.getElementById('flower-anim').classList.remove('hidden');
        });
    },

    // 场景17：接受/拒绝
    accept: function() {
        // 星火绽放特效 (简化版)
        // alert("✨（满屏烟花特效）\n谢谢你！我会努力的！"); // 移除弹窗
        this.startHeartBubbles(); // 触发爱心
        this.triggerFireworks();  // 触发烟花
        setTimeout(() => this.nextScene(), 3000); // 欣赏3秒后继续
    },
    
    reject: function() {
        alert("没关系，这份心意会一直在这里等你。");
        this.nextScene();
    },

    // 场景18：星座连线
    initConstellation: function() {
        const canvas = document.getElementById('constellation-canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        
        // 简单连线动画逻辑
        // ... (此处省略复杂坐标，用延时显示文字代替演示)
        
        setTimeout(() => {
            document.getElementById('end-msg-18').classList.remove('hidden');
            document.getElementById('btn-18').classList.remove('hidden');
        }, 2000);
    },
    
    // === Loading 逻辑 ===
    initLoading: function() {
        const screen = document.getElementById('loading-screen');
        const textEl = document.getElementById('loading-text');
        const numEl = document.getElementById('progress-num');
        
        const texts = [
            "正在收集散落的星光...",
            "正在从银河系调取记忆...",
            "正在酝酿一场温柔...",
            "正在准备给你的礼物..."
        ];
        
        let progress = 0;
        const timer = setInterval(() => {
            // 随机速度
            progress += Math.floor(Math.random() * 3) + 1;
            if (progress > 100) progress = 100;
            
            numEl.innerText = progress + '%';
            
            // 每20%切一次文案
            if (progress % 20 === 0 && progress < 100) {
                textEl.innerText = texts[Math.floor(Math.random() * texts.length)];
            }
            
            if (progress >= 100) {
                clearInterval(timer);
                setTimeout(() => {
                    screen.style.opacity = 0;
                    setTimeout(() => {
                        screen.style.display = 'none';
                    }, 1000);
                }, 500);
            }
        }, 30); // 加载速度
    },

    // === 烟花逻辑 ===
    triggerFireworks: function() {
        const canvas = document.getElementById('fireworks-canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        
        const particles = [];
        function createFirework(x, y) {
            const count = 80; // 粒子数
            const hue = Math.random() * 360;
            for (let i = 0; i < count; i++) {
                particles.push({
                    x: x, y: y,
                    angle: Math.random() * Math.PI * 2,
                    speed: Math.random() * 5 + 2,
                    friction: 0.95,
                    gravity: 0.1,
                    hue: hue,
                    alpha: 1,
                    decay: Math.random() * 0.015 + 0.005
                });
            }
        }

        function animate() {
            ctx.globalCompositeOperation = 'destination-out';
            ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.globalCompositeOperation = 'lighter';

            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.speed *= p.friction;
                p.x += Math.cos(p.angle) * p.speed;
                p.y += Math.sin(p.angle) * p.speed + p.gravity;
                p.alpha -= p.decay;

                if (p.alpha <= 0) {
                    particles.splice(i, 1);
                } else {
                    ctx.fillStyle = `hsla(${p.hue}, 100%, 60%, ${p.alpha})`;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            requestAnimationFrame(animate);
        }
        
        animate();
        
        // 自动放几朵
        let fwCount = 0;
        const fwTimer = setInterval(() => {
            createFirework(
                Math.random() * canvas.width, 
                Math.random() * canvas.height * 0.6
            );
            fwCount++;
            if (fwCount > 5) clearInterval(fwTimer);
        }, 800);
    },
    
    finishAll: function() {
        this.triggerFireworks(); // 触发烟花
        this.startHeartBubbles(); // 触发爱心 (新增)
        const btn = document.querySelector('.btn-heart');
        btn.innerText = "已收下 ❤️";
        btn.disabled = true;
        btn.style.borderColor = "transparent";
        
        // 1秒后显示跳转按钮，让用户自己点
        setTimeout(() => {
            const nextBtn = document.getElementById('btn-final-next');
            if (nextBtn) {
                nextBtn.classList.remove('hidden');
                nextBtn.classList.add('fade-in'); // 加个淡入效果
            }
        }, 1000);
    },

    // === 浪漫粒子逻辑 ===
    startPetalRain: function() {
        const container = document.getElementById('petal-rain');
        // 每400ms生成一片
        setInterval(() => {
            const petal = document.createElement('div');
            petal.className = 'petal';
            petal.style.left = Math.random() * 100 + 'vw';
            // 随机大小和颜色微调
            const size = Math.random() * 10 + 10;
            petal.style.width = size + 'px'; petal.style.height = size + 'px';
            petal.style.animationDuration = (Math.random() * 5 + 5) + 's';
            petal.style.backgroundColor = `rgba(255, ${Math.random()*50+150}, ${Math.random()*50+180}, 0.6)`; // 随机粉色
            
            container.appendChild(petal);
            // 动画结束后清理
            setTimeout(() => petal.remove(), 11000);
        }, 400);
    },

    startHeartBubbles: function() {
        const container = document.getElementById('heart-bubbles');
        // 密集生成爱心
        const timer = setInterval(() => {
            const heart = document.createElement('div');
            heart.className = 'heart-bubble';
            heart.innerHTML = '❤';
            heart.style.left = Math.random() * 100 + 'vw';
            heart.style.fontSize = (Math.random() * 20 + 15) + 'px';
            heart.style.animationDuration = (Math.random() * 3 + 3) + 's';
            heart.style.color = `hsl(${Math.random()*40+320}, 100%, 65%)`; // 随机粉红到深红
            
            container.appendChild(heart);
            setTimeout(() => heart.remove(), 7000);
        }, 200);
        
        // 10秒后停止生成，避免太乱
        setTimeout(() => clearInterval(timer), 10000);
    },

    // === 交互粒子 ===
    initMouseTrail: function() {
        let throttle = 0;
        document.addEventListener('mousemove', (e) => {
            throttle++;
            if (throttle % 3 !== 0) return; // 节流
            
            const star = document.createElement('div');
            star.className = 'trail-star';
            star.style.left = (e.pageX - 5) + 'px';
            star.style.top = (e.pageY - 5) + 'px';
            
            // 随机偏移一点
            const offset = Math.random() * 10 - 5;
            star.style.transform = `translate(${offset}px, ${offset}px)`;
            
            document.body.appendChild(star);
            setTimeout(() => star.remove(), 800);
        });
    },

    startFireflies: function() {
        const container = document.getElementById('firefly-layer');
        // 生成30个萤火虫
        for(let i=0; i<30; i++) {
            const fly = document.createElement('div');
            fly.className = 'firefly';
            fly.style.left = Math.random() * 100 + 'vw';
            fly.style.top = Math.random() * 100 + 'vh';
            // 随机大小 4-8px
            const size = Math.random() * 4 + 4;
            fly.style.width = size + 'px';
            fly.style.height = size + 'px';
            // 随机动画延迟
            fly.style.animationDelay = Math.random() * 5 + 's';
            fly.style.animationDuration = (Math.random() * 3 + 3) + 's';
            
            container.appendChild(fly);
        }
    },

    // === 音乐控制系统 ===
    playTrack: function(trackId) {
        this.forcePlaying = true; // 标记为强制播放状态，防止预热逻辑打断
        console.log(`🎵 尝试播放音轨 ${trackId}...`);
        const audio = trackId === 1 ? this.bgMusic1 : this.bgMusic2;
        const other = trackId === 1 ? this.bgMusic2 : this.bgMusic1;
        
        // 确保另一个停止
        other.pause();
        other.currentTime = 0;
        
        // 检查就绪状态
        if (audio.readyState === 0) {
            console.warn(`⚠️ 音轨 ${trackId} 尚未就绪，尝试重新加载...`);
            audio.load();
        }

        audio.volume = 1;
        const playPromise = audio.play();
        
        if (playPromise !== undefined) {
            playPromise.then(() => {
                console.log(`▶️ 音轨 ${trackId} 播放成功`);
                this.isPlaying = true;
                this.currentTrack = trackId;
                document.getElementById('music-control').classList.add('playing');
            }).catch(error => {
                console.error(`❌ 播放失败 (Track ${trackId}):`, error);
                if (error.name === 'NotAllowedError') {
                    console.log("💡 提示：浏览器阻止了自动播放。请确保用户已与页面交互。");
                } else if (error.name === 'NotSupportedError') {
                    console.log("💡 提示：音频格式不支持或路径错误。请检查 1.mp3/2.mp3 是否存在。");
                }
            });
        }
    },

    switchTrack: function(newTrackId) {
        if (this.currentTrack === newTrackId) return;
        
        const oldAudio = this.currentTrack === 1 ? this.bgMusic1 : this.bgMusic2;
        const newAudio = newTrackId === 1 ? this.bgMusic1 : this.bgMusic2;
        
        // 淡出旧的
        let vol = 1;
        const fadeOut = setInterval(() => {
            vol -= 0.1;
            if (vol <= 0) {
                clearInterval(fadeOut);
                oldAudio.pause();
                oldAudio.currentTime = 0;
                
                // 播放新的
                if (this.isPlaying) {
                    newAudio.volume = 1;
                    newAudio.play();
                    this.currentTrack = newTrackId;
                }
            } else {
                oldAudio.volume = vol;
            }
        }, 100);
    },

    toggleMusic: function() {
        const audio = this.currentTrack === 1 ? this.bgMusic1 : this.bgMusic2;
        const btn = document.getElementById('music-control');
        
        if (this.isPlaying) {
            audio.pause();
            this.isPlaying = false;
            btn.classList.remove('playing');
        } else {
            audio.play();
            this.isPlaying = true;
            btn.classList.add('playing');
        }
    },

    // === 背景星空 ===
    initStarfield: function() {
        // 简单的Canvas星空实现，参考之前的代码，此处省略以节省长度
        // 需确保 updateColors() 能响应主题切换
    },
    
    initShootingStars: function() {
        // 自动流星逻辑
        setInterval(() => this.createShootingStar(), 4000);
    },
    
    createShootingStar: function(force = false) {
        const container = document.getElementById('shooting-stars');
        const star = document.createElement('div');
        star.className = 'shooting-star';
        // 样式需在CSS中定义 .shooting-star { position: absolute; width: 2px; height: 2px; background: white; ... }
        // 简单模拟：
        star.style.position = 'absolute';
        star.style.left = Math.random() * 100 + 'vw';
        star.style.top = Math.random() * 50 + 'vh';
        star.style.width = '3px'; star.style.height = '3px';
        star.style.background = '#fff';
        star.style.boxShadow = '0 0 10px #fff';
        star.style.transition = 'transform 1s, opacity 1s';
        
        container.appendChild(star);
        
        setTimeout(() => {
            star.style.transform = 'translate(-100px, 100px)';
            star.style.opacity = 0;
        }, 10);
        
        setTimeout(() => star.remove(), 1000);
    }
};

// 启动监听
window.addEventListener('DOMContentLoaded', () => {
    app.init();
    app.initScene9(); // 绑定许愿事件
    app.initFlowerEgg(); // 绑定送花事件
});

// 个人信息与技术沉淀内容（站点内展示数据，可在此统一修改）

export const profile = {
  name: '张健',
  title: '8 年前端开发 · 前后端一体 · B 端中后台方向',
  intro:
    '从事前端开发 8 年，其中 3 年前后端一体开发经历，长期面向 B 端中后台与企业应用交付。' +
    '平时习惯把反复用到的交互、组件和通用逻辑沉淀下来，持续归纳自己的技术积累。',
  location: '深圳 · 宝安',
  education: '本科（专升本）',
  phone: '13122186457',
  email: '530870887@qq.com',
  resumeFile: '/resume/zhangjian-resume.pdf'
}

export const skillTags = [
  'Vue2 / Vue3',
  'Vuex / Pinia',
  'Element UI / Element Plus',
  'Vue Router',
  'uni-app',
  'ES6+',
  'TypeScript',
  'CSS3 / 响应式',
  'Axios',
  'Node.js',
  'ECharts',
  '地图可视化',
  'SQL Server',
  'GeneXus 低代码',
  'IIS 部署',
  'Webpack',
  'Git / SVN',
  'AI 辅助开发'
]

// 技术沉淀分类：条目为多年开发中通用能力的归纳，不对应具体公司业务项目
export const summaryGroups = [
  {
    id: 'component',
    title: '组件与界面',
    icon: 'el-icon-menu',
    demo: [
      { anchor: 'demo-form', label: '表单演示' },
      { anchor: 'demo-table', label: '表格演示' },
      { anchor: 'demo-tags', label: '标签演示' }
    ],
    items: [
      {
        name: '公共组件封装',
        desc: '将表单、表格、弹窗等重复出现的界面抽象为公共组件，统一交互与样式，减少页面重复代码。'
      },
      {
        name: '页面模板化',
        desc: '归纳列表页、详情页的通用结构，同类页面按模板复用，提高开发与维护效率。'
      },
      {
        name: '响应式布局',
        desc: '使用 H5 / CSS3 完成页面布局，适配 PC 端与移动端的不同屏幕尺寸。'
      }
    ]
  },
  {
    id: 'request',
    title: '请求与状态',
    icon: 'el-icon-connection',
    demo: [
      { anchor: 'demo-request', label: '请求演示' },
      { anchor: 'demo-state', label: '状态演示' },
      { anchor: 'demo-permission', label: '权限演示' }
    ],
    items: [
      {
        name: '请求统一封装',
        desc: '基于 Axios 做基础配置、请求与响应拦截，统一处理错误提示和登录态失效场景。'
      },
      {
        name: '状态管理',
        desc: '使用 Vuex / Pinia 集中维护公共状态，理清数据流向，避免状态散落在各页面。'
      },
      {
        name: '路由与权限入口',
        desc: '按模块组织 Vue Router 路由，页面访问权限在路由层统一做入口校验。'
      }
    ]
  },
  {
    id: 'visual',
    title: '数据与可视化',
    icon: 'el-icon-data-analysis',
    demo: [
      { anchor: 'demo-chart', label: '图表演示' },
      { anchor: 'demo-map', label: '地图演示' },
      { anchor: 'demo-upload', label: '上传演示' }
    ],
    items: [
      {
        name: '图表展示与联动',
        desc: '使用 ECharts 实现柱状图、折线图、饼图，按站点、时间等维度切换并联动展示。'
      },
      {
        name: '地图区域绘制',
        desc: '基于 ECharts 地图底图叠加圆形、多边形、不规则区域，保存经纬度坐标并支持回显，用于区域配置类场景。'
      },
      {
        name: '分片上传与断点续传',
        desc: '大文件按分片上传、控制并发数，支持断点续传，弱网下避免整包重复传输。'
      }
    ]
  },
  {
    id: 'backend',
    title: '前后端协作',
    icon: 'el-icon-s-cooperation',
    items: [
      {
        name: 'REST 接口对接',
        desc: '按 RESTful 规范与后端约定字段、状态码和异常处理方式，保持前后端协作口径一致。'
      },
      {
        name: '数据结构配合',
        desc: '使用 SQL Server 表、视图与存储过程，配合后端梳理表关系并整理数据字典。'
      },
      {
        name: '低代码建模与部署',
        desc: '通过 GeneXus 完成事务建模、接口生成与业务逻辑实现，并负责 IIS 站点部署。'
      }
    ]
  },
  {
    id: 'engineering',
    title: '工程实践',
    icon: 'el-icon-set-up',
    items: [
      {
        name: '模块拆分与方法沉淀',
        desc: '按业务模块拆分代码，通用方法与工具函数集中沉淀，在项目内统一复用。'
      },
      {
        name: '构建与版本协作',
        desc: '使用 Webpack 进行构建配置，通过 Git / SVN 进行团队版本管理与协作。'
      },
      {
        name: '代码整理与重构',
        desc: '对旧代码做重构与规范化整理，梳理页面骨架与接口代码，提升可读性与可维护性。'
      }
    ]
  },
  {
    id: 'ai',
    title: 'AI 辅助开发',
    icon: 'el-icon-magic-stick',
    items: [
      {
        name: 'AI 编码流程',
        desc: '借助 AI 工具生成页面骨架与接口代码、重构旧代码、辅助定位报错，融入日常开发流程。'
      },
      {
        name: '提示词规范',
        desc: '通过提示词约束输出结构与代码风格，让生成结果保持规范、可复核。'
      },
      {
        name: '生成结果复核',
        desc: '对 AI 产出的代码逐行复核，识别问题后再提交，不盲信生成内容。'
      }
    ]
  }
]

export const learnHabits = [
  {
    title: '沉淀通用能力',
    desc: '把项目中反复用到的交互、样式和通用逻辑抽成公共组件或工具方法，在后续开发中直接复用，避免重复造轮子。'
  },
  {
    title: '记录问题与结论',
    desc: '遇到疑难问题时记录排查过程和最终结论，定期整理成笔记，方便后续遇到同类问题时快速查阅。'
  },
  {
    title: '持续梳理技术经验',
    desc: '关注前端技术趋势，定期归纳 Vue 生态、工程化和前后端协作方面的经验，保持知识结构更新。'
  }
]

export const experiences = [
  {
    period: '2024.11 – 2026.09',
    role: '前端开发工程师',
    company: '驻场影像科技企业',
    stack: 'Vue3 / Element Plus / Pinia / 地图可视化 / 大文件上传'
  },
  {
    period: '2021.10 – 2024.09',
    role: '前端开发工程师',
    company: '驻场政企项目',
    stack: 'Vue2 / Element UI / ECharts / 报表接入'
  },
  {
    period: '2018.07 – 2021.07',
    role: '前后端开发工程师',
    company: '企业服务软件公司',
    stack: 'Vue2 / uni-app / GeneXus 低代码 / SQL Server'
  }
]

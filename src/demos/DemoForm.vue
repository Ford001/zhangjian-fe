<template>
  <div class="demo-block">
    <div class="demo-head">
      <div>
        <h4>配置驱动的公共表单</h4>
        <p class="demo-desc">输入框、下拉、单选、复选、开关、日期、多行文本均由配置生成，控件宽度统一；新增字段只需补充配置项。表单提交经 Node.js（Express）接口写入 PostgreSQL 数据库，并在下方回查最近提交记录，后端未启动时回退本地演示数据。</p>
      </div>
      <div class="demo-tags">
        <el-tag size="small">Vue2</el-tag>
        <el-tag size="small">Element UI</el-tag>
        <el-tag size="small">配置驱动</el-tag>
      </div>
    </div>

    <el-form ref="form" :model="form" :rules="rules" label-width="90px" class="demo-form">
      <el-form-item v-for="field in fields" :key="field.prop" :label="field.label" :prop="field.prop">
        <el-autocomplete
          v-if="field.type === 'autocomplete'"
          v-model="form[field.prop]"
          :fetch-suggestions="queryNameSuggestions"
          :placeholder="field.placeholder"
          clearable
          style="width: 100%"
        />
        <el-input
          v-else-if="field.type === 'input'"
          v-model="form[field.prop]"
          :placeholder="field.placeholder"
          clearable
          style="width: 100%"
        />
        <el-select
          v-else-if="field.type === 'select'"
          v-model="form[field.prop]"
          :placeholder="field.placeholder"
          clearable
          style="width: 100%"
        >
          <el-option v-for="opt in field.options" :key="opt.value" :label="opt.label" :value="opt.value" />
        </el-select>
        <el-radio-group v-else-if="field.type === 'radio'" v-model="form[field.prop]">
          <el-radio v-for="opt in field.options" :key="opt.value" :label="opt.value">{{ opt.label }}</el-radio>
        </el-radio-group>
        <el-checkbox-group v-else-if="field.type === 'checkbox'" v-model="form[field.prop]">
          <el-checkbox v-for="opt in field.options" :key="opt.value" :label="opt.value">{{ opt.label }}</el-checkbox>
        </el-checkbox-group>
        <el-switch
          v-else-if="field.type === 'switch'"
          v-model="form[field.prop]"
          :active-text="field.activeText"
          :inactive-text="field.inactiveText"
        />
        <el-date-picker
          v-else-if="field.type === 'date'"
          v-model="form[field.prop]"
          type="date"
          value-format="yyyy-MM-dd"
          :placeholder="field.placeholder"
          style="width: 100%"
        />
        <el-input
          v-else-if="field.type === 'textarea'"
          v-model="form[field.prop]"
          type="textarea"
          :rows="3"
          :placeholder="field.placeholder"
        />
      </el-form-item>

      <el-form-item>
        <el-button type="primary" :loading="submitting" @click="onSubmit">提交校验</el-button>
        <el-button @click="onReset">重置</el-button>
      </el-form-item>
    </el-form>

    <el-alert
      v-if="submitted"
      :type="submitOffline ? 'warning' : 'success'"
      :closable="false"
      :title="submitOffline ? '校验通过，本地演示回显（后端未启动，数据未入库）' : '提交成功，数据已写入数据库'"
      style="margin-top: 8px"
    />
    <pre v-if="submitted" class="demo-result">{{ resultText }}</pre>

    <div class="demo-recent" style="margin-top: 18px">
      <div class="demo-toolbar">
        <h5 style="margin: 0">最近提交（数据库回查）</h5>
        <el-tag v-if="recentOffline" type="info" size="small">本地演示数据</el-tag>
      </div>
      <el-table :data="recent" border stripe size="small" align="center" header-align="center" empty-text="暂无提交记录">
        <el-table-column prop="name" label="姓名" width="90" />
        <el-table-column prop="gender" label="性别" width="70" />
        <el-table-column prop="role" label="角色" width="100" />
        <el-table-column prop="city" label="城市" width="80" />
        <el-table-column prop="skills" label="技能方向" min-width="140" />
        <el-table-column prop="remote" label="远程" width="70" />
        <el-table-column prop="entryDate" label="入职日期" width="110" />
        <el-table-column prop="remark" label="备注" min-width="120" show-overflow-tooltip />
        <el-table-column prop="createdAt" label="提交时间" width="160" />
      </el-table>
    </div>
  </div>
</template>

<script>
import { createSubmission, fetchSubmissions, fetchEmployeeNames } from '../api/demo'

const FALLBACK_NAMES = ['张健', '李铭', '王芳', '赵磊', '陈静', '刘伟', '周敏', '黄强']

export default {
  name: 'DemoForm',
  data() {
    return {
      fields: [
        { prop: 'name', label: '姓名', type: 'autocomplete', placeholder: '可输入或从下拉选择姓名', required: true },
        {
          prop: 'gender',
          label: '性别',
          type: 'radio',
          options: [
            { label: '男', value: '男' },
            { label: '女', value: '女' }
          ]
        },
        {
          prop: 'role',
          label: '角色',
          type: 'select',
          placeholder: '请选择角色',
          required: true,
          options: [
            { label: '前端开发', value: '前端开发' },
            { label: '后端开发', value: '后端开发' },
            { label: '全栈开发', value: '全栈开发' }
          ]
        },
        {
          prop: 'city',
          label: '城市',
          type: 'select',
          placeholder: '请选择城市',
          options: [
            { label: '深圳', value: '深圳' },
            { label: '广州', value: '广州' },
            { label: '长沙', value: '长沙' }
          ]
        },
        {
          prop: 'skills',
          label: '技能方向',
          type: 'checkbox',
          options: [
            { label: 'Vue2', value: 'Vue2' },
            { label: 'Vue3', value: 'Vue3' },
            { label: 'Node.js', value: 'Node.js' },
            { label: 'uni-app', value: 'uni-app' }
          ]
        },
        { prop: 'remote', label: '接受远程', type: 'switch', activeText: '是', inactiveText: '否' },
        { prop: 'entryDate', label: '入职日期', type: 'date', placeholder: '选择日期' },
        { prop: 'remark', label: '备注', type: 'textarea', placeholder: '补充说明（选填）' }
      ],
      form: {
        name: '',
        gender: '男',
        role: '',
        city: '',
        skills: [],
        remote: false,
        entryDate: '',
        remark: ''
      },
      submitted: false,
      submitOffline: false,
      submitting: false,
      recent: [],
      recentOffline: false,
      nameOptions: []
    }
  },
  computed: {
    rules() {
      const r = {}
      this.fields.forEach(f => {
        if (f.required) {
          r[f.prop] = [{ required: true, message: `请填写${f.label}`, trigger: ['blur', 'change'] }]
        }
      })
      return r
    },
    resultText() {
      return JSON.stringify(this.form, null, 2)
    }
  },
  mounted() {
    this.loadNames()
    this.loadRecent()
  },
  methods: {
    async loadNames() {
      try {
        const res = await fetchEmployeeNames()
        this.nameOptions = (res.data || []).filter(Boolean)
      } catch (e) {
        this.nameOptions = FALLBACK_NAMES
      }
    },
    queryNameSuggestions(queryString, cb) {
      const q = (queryString || '').trim()
      const list = q ? this.nameOptions.filter(n => n.includes(q)) : this.nameOptions.slice()
      cb(list.map(name => ({ value: name })))
    },
    async loadRecent() {
      try {
        const res = await fetchSubmissions()
        this.recent = (res.data || []).map(item => ({
          name: item.Name,
          gender: item.Gender,
          role: item.Role,
          city: item.City,
          skills: item.Skills,
          remote: item.Remote ? '是' : '否',
          entryDate: item.EntryDate ? String(item.EntryDate).slice(0, 10) : '',
          remark: item.Remark,
          createdAt: item.CreatedAt
        }))
        this.recentOffline = false
      } catch (e) {
        this.recentOffline = true
        this.recent = []
      }
    },
    onSubmit() {
      this.$refs.form.validate(async valid => {
        if (!valid) return
        this.submitting = true
        try {
          await createSubmission({ ...this.form })
          this.submitted = true
          this.submitOffline = false
          this.loadRecent()
        } catch (e) {
          // 后端未启动时回退本地回显，界面流程仍可演示
          this.submitted = true
          this.submitOffline = true
        } finally {
          this.submitting = false
        }
      })
    },
    onReset() {
      this.$refs.form.resetFields()
      this.form.skills = []
      this.form.remote = false
      this.submitted = false
      this.submitOffline = false
    }
  }
}
</script>

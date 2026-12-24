/* Goldy AI · Autonomous Core JM V1.0 — Zero-LLM Bilingual Rule Engine
 * Handles deterministic ZH/EN intent recognition, slot extraction (date/time/category),
 * basic chat/Q&A, logic checks, writing/summary/doc templates, structured task JSON,
 * and basic error/consistency checks — always transparently labeled `engine: 'rule-engine'`.
 */
(function (root) {
  'use strict';

  const pad = (n) => String(n).padStart(2, '0');
  const isZh = (s) => /[\u4e00-\u9fff]/.test(String(s || ''));

  function formatDate(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function extractDateTime(text, nowMs = Date.now()) {
    const s = String(text || '');
    const now = new Date(nowMs);
    let due = null;
    let dueTime = null;

    // Explicit YYYY-MM-DD
    const iso = s.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
    if (iso) {
      due = `${iso[1]}-${pad(iso[2])}-${pad(iso[3])}`;
    } else if (/大后天/.test(s)) {
      const d = new Date(now); d.setDate(d.getDate() + 3); due = formatDate(d);
    } else if (/后天|day after tomorrow/i.test(s)) {
      const d = new Date(now); d.setDate(d.getDate() + 2); due = formatDate(d);
    } else if (/明天|tomorrow/i.test(s)) {
      const d = new Date(now); d.setDate(d.getDate() + 1); due = formatDate(d);
    } else if (/今天|今日|today/i.test(s)) {
      due = formatDate(now);
    } else if (/昨天|yesterday/i.test(s)) {
      const d = new Date(now); d.setDate(d.getDate() - 1); due = formatDate(d);
    } else {
      const md = s.match(/(\d{1,2})月(\d{1,2})[日号]/);
      if (md) due = `${now.getFullYear()}-${pad(md[1])}-${pad(md[2])}`;
    }

    // Explicit HH:MM
    const hm = s.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
    if (hm) {
      dueTime = `${pad(hm[1])}:${hm[2]}`;
    } else {
      const zhT = s.match(/(上午|早上|中午|下午|晚上|凌晨)?\s*(\d{1,2})[点时](半|([0-5]?\d)分?)?/);
      if (zhT) {
        let h = Number(zhT[2]);
        const period = zhT[1] || '';
        const m = zhT[3] === '半' ? 30 : (zhT[4] ? Number(zhT[4]) : 0);
        if ((period === '下午' || period === '晚上') && h < 12) h += 12;
        if (period === '中午' && h < 11) h += 12;
        if (period === '凌晨' && h === 12) h = 0;
        if (h >= 0 && h <= 23 && m >= 0 && m <= 59) dueTime = `${pad(h)}:${pad(m)}`;
      }
    }

    return { due, dueTime };
  }

  function extractCategory(text) {
    const s = String(text || '');
    if (/提醒|remind|闹钟|alarm/i.test(s)) return 'reminder';
    if (/待办|todo|任务|task|完成/i.test(s)) return 'todo';
    if (/文档|doc|报告|方案|report|plan/i.test(s)) return 'doc';
    if (/便签|memo|灵感|idea|随手记/i.test(s)) return 'memo';
    if (/工作|work|会议|meeting|项目|project/i.test(s)) return 'work';
    if (/学习|study|课程|笔记|英语|english/i.test(s)) return 'study';
    if (/购物|买|buy|shop|清单/i.test(s)) return 'shopping';
    return 'note';
  }

  function stripCommandPrefix(text) {
    return String(text || '')
      .trim()
      .replace(/^(请)?(帮我|替我|给我|麻烦)?\s*(新建|创建|添加|记一下|记录一下|记下|写一篇|写个|写一份|生成|建一个|建个|加一条|加个|查找一下|查找|搜索|找一下|标记)?\s*(提醒|待办|任务|备忘|记事|便签|文档|记录|笔记)?\s*(我)?[：:，,\s]*/i, '')
      .replace(/\s*(已完成|完成了|做完了)$/i, '')
      .replace(/^(please\s+)?(create|add|save|make|new|remind me to|write)\s+(a\s+)?(note|memo|todo|task|reminder|doc|document)?\s*[:,-]?\s*/i, '')
      .trim();
  }

  function classifyIntent(text) {
    const s = String(text || '').trim();
    if (!s) return { intent: 'empty', confidence: 1.0 };

    // Safety check: refuse destructive requests without explicit confirmation
    if (/(删除全部|清空所有|批量删除|delete all|wipe all|erase all|rm -rf)/i.test(s)) {
      return { intent: 'unsafe_bulk_delete', confidence: 0.96 };
    }

    // Teaching & error correction
    if (/(记住这个规则|以后都要|下次遇到|我教你|学一下|正确做法是|正确的应该是|应该是|不对[，,]|你错了|teach you|remember this rule|from now on|the correct way is|you were wrong)/i.test(s)) {
      if (/(不对|错了|纠正|更正|正确.*是|wrong|correct)/i.test(s)) {
        return { intent: 'correct_error', confidence: 0.92 };
      }
      return { intent: 'teach_knowledge', confidence: 0.9 };
    }

    // Memory actions (ordered from most specific to general)
    if (/(标记.*完成|已完成|做完了|mark.*done|mark.*complete|completed)/i.test(s)) {
      return { intent: 'mark_done', confidence: 0.91 };
    }
    if (/(整理|分类|归类|归档|organize|categorize|sort notes)/i.test(s)) {
      return { intent: 'organize_records', confidence: 0.88 };
    }
    if (/(修改|更新|改成|编辑|update|edit|change note)/i.test(s)) {
      return { intent: 'update_record', confidence: 0.85 };
    }
    if (/(查找|查询|搜索|找一下|看看我之前|历史记忆|有什么记事|search|find note|query memory|show my notes|what did i save)/i.test(s)) {
      return { intent: 'query_history', confidence: 0.9 };
    }
    if (/(提醒我|设个提醒|定个提醒|创建提醒|remind me|create reminder|set reminder)/i.test(s)) {
      return { intent: 'create_reminder', confidence: 0.93 };
    }
    if (/(待办|任务|todo|task|计划去做|别忘了做)/i.test(s) && /(新建|创建|添加|加|建|写|create|add|new|别忘了)/i.test(s)) {
      return { intent: 'create_todo', confidence: 0.9 };
    }
    if (/(写文档|新建文档|编写文档|生成报告|write a doc|create document|draft report)/i.test(s)) {
      return { intent: 'create_doc', confidence: 0.89 };
    }
    if (/(便签|memo|灵感|随手记)/i.test(s)) {
      return { intent: 'create_memo', confidence: 0.88 };
    }
    if (/(记一下|记录一下|记下|新建记事|创建记事|加条记事|写备忘|save note|create note|add note|remember that)/i.test(s)) {
      return { intent: 'create_note', confidence: 0.9 };
    }

    // Writing / summary / structured tasks
    if (/(总结|摘要|概括|提炼|summarize|summary|tldr)/i.test(s)) {
      return { intent: 'summarize', confidence: 0.86 };
    }
    if (/(拆解任务|任务清单|步骤|analyze task|break down|checklist)/i.test(s)) {
      return { intent: 'analyze_task', confidence: 0.84 };
    }
    if (/(检查错误|校验|check error|validate|review)/i.test(s)) {
      return { intent: 'check_errors', confidence: 0.84 };
    }
    if (/(你是谁|什么模型|哪个ai|用的什么引擎|who are you|what model|which engine)/i.test(s)) {
      return { intent: 'identity', confidence: 0.95 };
    }
    if (/(你好|嗨|哈喽|早上好|下午好|晚上好|hello|hi|hey|good morning|good evening)/i.test(s)) {
      return { intent: 'greeting', confidence: 0.95 };
    }
    return { intent: 'general_qa', confidence: 0.45 };
  }

  function summarizeText(text, maxSentences = 3) {
    const clean = String(text || '').trim();
    const parts = clean.split(/[。！？!?\n]+/).map((x) => x.trim()).filter(Boolean);
    if (!parts.length) return '';
    return parts.slice(0, maxSentences).join('；') + (parts.length > maxSentences ? '…' : '');
  }

  function checkDraftErrors(text) {
    const s = String(text || '');
    const issues = [];
    if (!s.trim()) issues.push('内容为空 / Empty text');
    if (/(sk-[A-Za-z0-9]{16,}|AIza[0-9A-Za-z\-_]{20,})/.test(s)) {
      issues.push('检测到疑似 API 密钥，请勿保存到普通记事或发回聊天窗口');
    }
    const openParens = (s.match(/[（(]/g) || []).length;
    const closeParens = (s.match(/[）)]/g) || []).length;
    if (openParens !== closeParens) issues.push('括号未成对闭合');
    if (/\s{4,}/.test(s)) issues.push('存在连续多余空格');
    const urls = s.match(/https?:\/\/[^\s]+/g) || [];
    for (const u of urls) {
      if (/(generativelanguage|openai|anthropic)/i.test(u)) {
        issues.push(`检测到第三方模型 API 地址：${u}`);
      }
    }
    return { ok: issues.length === 0, issues };
  }

  function buildStructuredTask(text, nowMs = Date.now()) {
    const intent = classifyIntent(text);
    const { due, dueTime } = extractDateTime(text, nowMs);
    const category = extractCategory(text);
    const content = stripCommandPrefix(text) || String(text || '').trim();
    return {
      schema: 'goldy.jm.task.v1',
      intent: intent.intent,
      confidence: intent.confidence,
      category,
      task: category === 'todo' || intent.intent === 'create_todo' || intent.intent === 'create_reminder',
      text: content,
      due,
      dueTime,
      createdAt: nowMs,
      sourceEngine: 'rule-engine',
    };
  }

  function analyzeTaskSteps(text) {
    const zh = isZh(text);
    const task = buildStructuredTask(text);
    const steps = zh ? [
      `1. 明确目标：${task.text}`,
      `2. 确认时间与分类：${task.due ? task.due + (task.dueTime ? ' ' + task.dueTime : '') : '未指定日期'} · 分类 ${task.category}`,
      '3. 执行与校验：实际写入 AI记忆 并收到事务提交回执后，再报告完成。',
      '4. 复盘沉淀：若过程中有纠错或新规则，保存为学习记录供下次复用。'
    ] : [
      `1. Clarify goal: ${task.text}`,
      `2. Confirm schedule & category: ${task.due ? task.due + (task.dueTime ? ' ' + task.dueTime : '') : 'no date specified'} · ${task.category}`,
      '3. Execute & verify: report completion only after the Memory store transaction commits.',
      '4. Learn: save any user correction for reuse on similar tasks.'
    ];
    return { structured: task, steps, text: steps.join('\n') };
  }

  const api = Object.freeze({
    isZh,
    extractDateTime,
    extractCategory,
    stripCommandPrefix,
    classifyIntent,
    summarizeText,
    checkDraftErrors,
    buildStructuredTask,
    analyzeTaskSteps,
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GoldyJMRuleEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);

'use client';

import { useState, useEffect } from 'react';
import { Key, Link2, Cpu, Save, Check, AlertCircle, RotateCcw, Sparkles, Wifi, WifiOff, Brain } from 'lucide-react';
import { loadConfig, saveConfig, PRESETS, type LLMConfig } from '@/lib/settingsStorage';
import { isLLMEnabled } from '@/lib/llm/client';
import { usePsychologyStore, setPsychologyEnabledPersisted } from '@/store/psychologyStore';

// API Key 设置面板（独立设置页）。
// 用户可以在这里填入自己的 LLM API Key / Base URL / Model，保存后会写入 localStorage。
// 后续 API 路由会从 request header 里读取客户端传入的这三项，覆盖服务端 env。

export function SettingsClient() {
  const [cfg, setCfg] = useState<LLMConfig>(() => loadConfig());
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [serverHasKey, setServerHasKey] = useState(false);
  const psychEnabled = usePsychologyStore(s => s.enabled);
  const hydratePsychology = usePsychologyStore(s => s.hydrate);

  useEffect(() => {
    setServerHasKey(isLLMEnabled());
    hydratePsychology();
  }, [hydratePsychology]);

  const dirty =
    cfg.apiKey !== '' || cfg.baseUrl !== '' || cfg.model !== '';

  const save = () => {
    saveConfig(cfg);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const clear = () => {
    setCfg({ apiKey: '', baseUrl: '', model: '' });
    saveConfig({ apiKey: '', baseUrl: '', model: '' });
    setTestResult(null);
  };

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setCfg(c => ({ ...c, baseUrl: p.baseUrl, model: p.model }));
  };

  const test = async () => {
    if (!cfg.baseUrl || !cfg.model || !cfg.apiKey) {
      setTestResult({ ok: false, msg: '三项都需要填写才能测试' });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-client-api-key': cfg.apiKey,
          'x-client-base-url': cfg.baseUrl,
          'x-client-model': cfg.model,
        },
        body: JSON.stringify({
          scenarioId: 'advisor-emergency',
          nodeIndex: 0,
          userText: '你好',
          stays: 0,
        }),
      });
      if (!res.ok) {
        setTestResult({ ok: false, msg: `服务返回 ${res.status}` });
      } else {
        // 读一下 stream 看能不能拿到第一个 chunk
        const reader = res.body?.getReader();
        const first = reader ? (await reader.read()).value : null;
        setTestResult({
          ok: !!first,
          msg: first ? '连接正常，能收到模型回复' : '连接已建立但未收到内容',
        });
      }
    } catch (e) {
      setTestResult({ ok: false, msg: e instanceof Error ? e.message : '请求失败' });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      {/* 标题区 */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight mb-2">API 设置</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          填入你自己的 LLM（大语言模型）API 凭据，让 AI 回复更自然真实。
          如果你不填，应用会使用内置的静态降级模式（功能完整但回复较固定）。
        </p>
      </div>

      {/* 状态概览 */}
      <div className={`mb-6 flex items-center gap-3 rounded-card border p-4 ${
        serverHasKey ? 'border-primary/30 bg-primary/5' : 'border-border bg-card'
      }`}>
        {serverHasKey ? (
          <>
            <Wifi className="h-5 w-5 text-primary" />
            <div className="text-sm">
              <div className="font-medium">服务端已配置 LLM</div>
              <div className="text-muted-foreground">即使不填也能运行，你填了会覆盖服务端配置</div>
            </div>
          </>
        ) : (
          <>
            <WifiOff className="h-5 w-5 text-neutral-400" />
            <div className="text-sm">
              <div className="font-medium">未配置 LLM</div>
              <div className="text-muted-foreground">当前使用静态降级模式，AI 回复为固定变体</div>
            </div>
          </>
        )}
      </div>

      {/* 预设端点 */}
      <div className="mb-4">
        <div className="text-xs text-muted-foreground mb-2">快速预设端点</div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map(p => (
            <button
              key={p.label}
              onClick={() => applyPreset(p)}
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground hover:border-primary/40 hover:text-primary transition"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 表单 */}
      <div className="space-y-4">
        <Field
          icon={<Key className="h-4 w-4" />}
          label="API Key"
          placeholder="sk-..."
          value={cfg.apiKey}
          onChange={v => setCfg(c => ({ ...c, apiKey: v }))}
          type="password"
        />
        <Field
          icon={<Link2 className="h-4 w-4" />}
          label="Base URL"
          placeholder="https://ark.cn-beijing.volces.com/api/v3"
          value={cfg.baseUrl}
          onChange={v => setCfg(c => ({ ...c, baseUrl: v }))}
        />
        <Field
          icon={<Cpu className="h-4 w-4" />}
          label="Model"
          placeholder="doubao-pro-32k 或你的模型 id"
          value={cfg.model}
          onChange={v => setCfg(c => ({ ...c, model: v }))}
        />
      </div>

      {/* 操作栏 */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          onClick={save}
          disabled={!dirty}
          className="inline-flex items-center gap-2 rounded-control bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saved ? '已保存' : '保存'}
        </button>

        <button
          onClick={test}
          disabled={testing || !cfg.apiKey || !cfg.baseUrl || !cfg.model}
          className="inline-flex items-center gap-2 rounded-control border border-border bg-card px-4 py-2 text-sm font-medium transition hover:border-primary/40 hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {testing ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          测试连接
        </button>

        <button
          onClick={clear}
          disabled={!dirty && !cfg.apiKey}
          className="inline-flex items-center gap-2 rounded-control border border-border bg-card px-4 py-2 text-sm text-muted-foreground transition hover:text-danger disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <RotateCcw className="h-4 w-4" />
          清空
        </button>
      </div>

      {/* 测试结果 */}
      {testResult && (
        <div className={`mt-4 flex items-start gap-2 rounded-control border p-3 text-sm ${
          testResult.ok ? 'border-primary/40 bg-primary/5 text-primary' : 'border-danger/40 bg-danger/5 text-danger'
        }`}>
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <div>{testResult.msg}</div>
        </div>
      )}

      {/* 心理引擎开关 */}
      <div className="mt-8">
        <div className="mb-2 text-xs font-medium text-muted-foreground">对话引擎</div>
        <div className={`flex items-start gap-3 rounded-control border p-4 transition ${
          psychEnabled ? 'border-primary/40 bg-primary/5' : 'border-border bg-card'
        }`}>
          <Brain className={`h-5 w-5 mt-0.5 shrink-0 ${psychEnabled ? 'text-primary' : 'text-neutral-400'}`} />
          <div className="flex-1 text-sm">
            <div className="font-medium">多维心理状态引擎</div>
            <div className="mt-1 text-xs text-muted-foreground leading-relaxed">
              开启后，对方会根据你的信任、恐惧、犹豫、警觉和已投入程度实时调整说法，
              并模拟真人打字节奏。关闭时使用原有的线性剧本模式。
            </div>
          </div>
          <button
            onClick={() => setPsychologyEnabledPersisted(!psychEnabled)}
            role="switch"
            aria-checked={psychEnabled}
            className={`relative mt-1 h-6 w-11 shrink-0 rounded-full transition ${
              psychEnabled ? 'bg-primary' : 'bg-neutral-300'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                psychEnabled ? 'left-[22px]' : 'left-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      {/* 安全提示 */}
      <div className="mt-8 rounded-control border border-border bg-muted/50 p-4 text-xs text-muted-foreground leading-relaxed">
        <div className="font-medium text-foreground mb-1">关于安全</div>
        你的 API Key 只保存在当前浏览器的 localStorage 中，不会上传到任何服务器。
        请求时通过 request header 传给后端路由，后端仅用于调用模型 API，不会被记录或转存。
        建议使用单独的、额度较低的 Key 用于演示环境。
      </div>
    </div>
  );
}

function Field({
  icon, label, placeholder, value, onChange, type = 'text',
}: {
  icon: React.ReactNode;
  label: string;
  placeholder?: string;
  value: string;
  onChange: (v: string) => void;
  type?: 'text' | 'password';
}) {
  return (
    <div>
      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {icon}
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-control border border-input bg-card px-3 py-2.5 text-sm font-mono placeholder:text-muted-foreground/50 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition"
        spellCheck={false}
      />
    </div>
  );
}

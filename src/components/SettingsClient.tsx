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
    <div className="mx-auto max-w-6xl px-4 py-12">
      {/* 标题区：眉标 + 宋体标题 + 导语，与首页同一套两行结构
          外壳对齐导航左边缘；正文列限宽，避免中文一行拉满 1100px 读不进去 */}
      <div className="max-w-[46rem] border-b border-border pb-6">
        <div className="type-eyebrow">配置 · 模型接入</div>
        <h1 className="type-title mt-2">API 设置</h1>
        <p className="mt-3 max-w-xl text-sm leading-[1.85] text-muted-foreground">
          填入你自己的 LLM（大语言模型）API 凭据，让 AI 回复更自然真实。如果你不填，应用会使用内置的静态降级模式——功能完整，但回复较固定。
        </p>
      </div>

      {/* 状态概览：连接状态是一条档案条目，不是彩色横幅 */}
      <div className="flex items-start gap-3 border-b border-border py-4">
        {serverHasKey ? (
          <Wifi className="mt-0.5 h-4 w-4 shrink-0 text-safe" />
        ) : (
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-neutral-500" />
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-[13px] font-medium text-foreground">
              {serverHasKey ? '服务端已配置 LLM' : '未配置 LLM'}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-tag border px-1.5 py-0 text-[10.5px] font-medium ${
                serverHasKey ? 'border-safe/30 bg-safe-soft text-safe' : 'border-border text-neutral-500'
              }`}
            >
              {serverHasKey ? '可覆盖' : '静态降级'}
            </span>
          </div>
          <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
            {serverHasKey
              ? '即使不填也能运行；你填的凭据会覆盖服务端配置。'
              : '当前使用静态降级模式，AI 回复为固定变体。'}
          </p>
        </div>
      </div>

      {/* 预设端点 */}
      <div className="border-b border-border py-5">
        <div className="type-eyebrow mb-3">快速预设端点</div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map(p => (
            <button
              key={p.label}
              onClick={() => applyPreset(p)}
              className="h-9 rounded-control border border-border bg-card px-3 text-[12.5px] text-muted-foreground transition-colors hover:border-neutral-300 hover:text-foreground"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 表单 */}
      <div className="space-y-5 border-b border-border py-5">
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

      {/* 操作栏。
          禁用态不用 opacity——透明度叠在宣纸底上会糊成一片脏灰，
          「清空」的红框降到 40% 后几乎看不见，反而像渲染坏了。
          改成显式的弱化配色：禁用时换浅底浅字，边框退回折痕色。 */}
      <div className="flex flex-wrap items-center gap-2.5 py-5">
        <button
          onClick={save}
          disabled={!dirty}
          className="inline-flex h-11 items-center gap-2 rounded-control bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-600"
        >
          {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saved ? '已保存' : '保存'}
        </button>

        <button
          onClick={test}
          disabled={testing || !cfg.apiKey || !cfg.baseUrl || !cfg.model}
          className="inline-flex h-11 items-center gap-2 rounded-control border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:border-neutral-300 disabled:cursor-not-allowed disabled:border-border disabled:bg-muted disabled:text-neutral-500"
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
          className="inline-flex h-11 items-center gap-2 rounded-control border border-danger/40 px-5 text-sm text-danger transition-colors hover:bg-danger-soft disabled:cursor-not-allowed disabled:border-border disabled:text-neutral-500 disabled:hover:bg-transparent"
        >
          <RotateCcw className="h-4 w-4" />
          清空
        </button>
      </div>

      {/* 测试结果：语义色提示条，无渐变 */}
      {testResult && (
        <div
          className={`flex items-start gap-2 rounded-control border px-3.5 py-2.5 text-[13px] leading-relaxed ${
            testResult.ok
              ? 'border-safe/30 bg-safe-soft text-safe'
              : 'border-danger/30 bg-danger-soft text-danger'
          }`}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>{testResult.msg}</div>
        </div>
      )}

      {/* 心理引擎开关 */}
      <div className="mt-8 border-t border-border pt-6">
        <div className="type-eyebrow mb-3">对话引擎</div>
        <div className="flex items-start gap-3 rounded-card border border-border bg-card p-4">
          <Brain
            className={`mt-0.5 h-5 w-5 shrink-0 ${psychEnabled ? 'text-primary' : 'text-neutral-500'}`}
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[13px] font-medium text-foreground">多维心理状态引擎</span>
              <span
                className={`rounded-tag border px-1.5 py-0 font-mono text-[10px] tracking-wide ${
                  psychEnabled ? 'border-primary text-foreground' : 'border-border text-neutral-500'
                }`}
              >
                {psychEnabled ? 'ON' : 'OFF'}
              </span>
            </div>
            <p className="mt-1.5 text-[12px] leading-[1.75] text-muted-foreground">
              开启后，对方会根据你的信任、恐惧、犹豫、警觉和已投入程度实时调整说法，并模拟真人打字节奏。关闭时使用原有的线性剧本模式。
            </p>
          </div>
          <button
            onClick={() => setPsychologyEnabledPersisted(!psychEnabled)}
            role="switch"
            aria-checked={psychEnabled}
            className={`relative mt-1 h-6 w-11 shrink-0 rounded-full transition-colors ${
              psychEnabled ? 'bg-primary' : 'bg-neutral-300'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-card shadow-soft transition-all ${
                psychEnabled ? 'left-[22px]' : 'left-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      {/* 安全提示：凹陷区，像案卷背面的附注 */}
      <div className="paper-sunk mt-6 px-4 py-3.5">
        <div className="mb-1 text-[12px] font-medium text-foreground">关于安全</div>
        <p className="text-[11.5px] leading-[1.8] text-muted-foreground">
          你的 API Key 只保存在当前浏览器的 localStorage 中，不会上传到任何服务器。请求时通过 request header 传给后端路由，后端仅用于调用模型 API，不会被记录或转存。建议使用单独的、额度较低的 Key 用于演示环境。
        </p>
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
      <label className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground">
        <span className="text-neutral-500">{icon}</span>
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-11 w-full rounded-control border border-input bg-card px-3 font-mono text-[13px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary"
        spellCheck={false}
      />
    </div>
  );
}

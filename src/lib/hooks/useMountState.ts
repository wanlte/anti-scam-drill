'use client';

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';

/**
 * 在客户端挂载后执行一次只读扫描（localStorage 等），用于把「首帧渲染」
 * 与「浏览器端读盘」分开，避免在渲染期触碰 window。
 *
 * 读取函数只会在挂载时调用一次；返回的 setter 与 useState 一致，供交互覆盖默认值。
 */
export function useMountState<T>(read: () => T, fallback: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(fallback);
  const readRef = useRef(read);
  useEffect(() => {
    // 挂载后同步读取浏览器存储，是刻意为之的 hydration 后置动作。
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValue(readRef.current());
  }, []);
  return [value, setValue];
}

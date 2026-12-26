import { beforeEach, describe, expect, it, vi } from 'vitest';
import { panelColumns, panelDrag, panelResize, readPanelSizes, writePanelSizes } from './panelResize';

describe('keyboard sidebar resizing', () => {
  it.each([
    ['left', false, 'ArrowRight', 310], ['left', false, 'ArrowLeft', 290],
    ['right', false, 'ArrowRight', 290], ['right', false, 'ArrowLeft', 310],
    ['left', true, 'ArrowRight', 290], ['left', true, 'ArrowLeft', 310],
    ['right', true, 'ArrowRight', 310], ['right', true, 'ArrowLeft', 290],
    ['left', false, 'Home', 160], ['left', false, 'End', 500],
    ['right', false, 'Home', 200], ['right', false, 'End', 600],
  ] as const)('%s RTL=%s %s moves the inner edge', (side, rtl, key, expected) => {
    expect(panelResize(300, key, side, rtl)).toBe(expected);
  });
  it('clamps at the same limits as pointer resizing and leaves other keys alone', () => {
    expect(panelResize(500, 'ArrowRight', 'left')).toBe(500);
    expect(panelResize(200, 'ArrowRight', 'right')).toBe(200);
    expect(panelResize(300, 'Tab', 'right')).toBeNull();
    expect(panelResize(300, 'ArrowDown', 'left')).toBeNull();
  });
});

describe('dragging a sidebar edge', () => {
  it.each([
    ['left', false, 340], ['right', false, 260], ['left', true, 260], ['right', true, 340],
  ] as const)('%s RTL=%s follows the pointer', (side, rtl, expected) => {
    expect(panelDrag(300, 40, side, rtl)).toBe(expected);
  });
  it('shares the movement between panels side by side, so the edge stays under the pointer', () => {
    const width = panelDrag(300, -100, 'right', false, 2);
    expect(width * 2).toBe(700);
  });
  it('stops at the limits', () => {
    expect(panelDrag(300, -900, 'right')).toBe(600);
    expect(panelDrag(300, 900, 'right')).toBe(200);
  });
  it('counts panels side by side, but not a strip of add-on tabs', () => {
    expect(panelColumns(300, 300)).toBe(1);
    expect(panelColumns(600, 300)).toBe(2);
    expect(panelColumns(599.9, 300)).toBe(2);
    expect(panelColumns(336, 300)).toBe(1);
    // The Navigator over the script, in a narrower window, takes no room.
    expect(panelColumns(0, 240)).toBe(1);
  });
});

describe('remembered panel sizes', () => {
  beforeEach(() => localStorage.clear());
  const initial = { left: 240, right: 300, bottom: 260 };

  it('start as they first were, and come back as they were left', () => {
    expect(readPanelSizes(900)).toEqual(initial);
    writePanelSizes({ left: 310, right: 520, bottom: 400 });
    expect(readPanelSizes(900)).toEqual({ left: 310, right: 520, bottom: 400 });
  });
  it('fit the window they come back to', () => {
    writePanelSizes({ left: 5, right: 5000, bottom: 600 });
    expect(readPanelSizes(500)).toEqual({ left: 160, right: 600, bottom: 350 });
  });
  it.each(['not json', 'null', '{"left":"wide","right":null}'])('ignore damaged storage: %s', (raw) => {
    localStorage.setItem('opendraft:panelSizes', raw);
    expect(readPanelSizes(900)).toEqual(initial);
  });
  it('do without storage', () => {
    const get = vi.spyOn(localStorage, 'getItem').mockImplementation(() => { throw new Error('denied'); });
    const set = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('denied'); });
    expect(readPanelSizes(900)).toEqual(initial);
    expect(() => writePanelSizes(initial)).not.toThrow();
    get.mockRestore();
    set.mockRestore();
  });
});

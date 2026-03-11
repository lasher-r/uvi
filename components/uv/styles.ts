// components/uv/styles.ts

import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingTop: 70,
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 18,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eyebrow: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    letterSpacing: 2,
    fontWeight: '700',
  },
  location: {
    marginTop: 6,
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
  },
  refreshButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerState: {
    paddingTop: 80,
    alignItems: 'center',
    gap: 12,
  },
  stateText: {
    color: '#fff',
    fontSize: 16,
  },
  errorCard: {
    borderRadius: 28,
    overflow: 'hidden',
    padding: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  errorTitle: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 20,
    marginBottom: 6,
  },
  errorBody: {
    color: 'rgba(255,255,255,0.86)',
    lineHeight: 20,
  },
  heroCard: {
    borderRadius: 32,
    padding: 24,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.1)',
    minHeight: 220,
    justifyContent: 'space-between',
  },
  heroLabel: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 18,
    fontWeight: '700',
  },
  heroValue: {
    color: '#fff',
    fontSize: 84,
    lineHeight: 88,
    fontWeight: '900',
    letterSpacing: -3,
  },
  heroAdvice: {
    color: '#fff',
    fontSize: 17,
    lineHeight: 24,
    maxWidth: '90%',
  },
  heroMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 16,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  metaPillActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  metaPillText: {
    color: '#fff',
    fontWeight: '600',
  },
  heroHint: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    marginTop: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  smallCard: {
    width: '48%',
    minHeight: 120,
    borderRadius: 24,
    overflow: 'hidden',
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  cardTitle: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 14,
    fontWeight: '700',
  },
  cardValue: {
    color: '#fff',
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '900',
    marginTop: 10,
  },
  cardValueSmall: {
    color: '#fff',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    marginTop: 10,
  },
  cardSub: {
    color: 'rgba(255,255,255,0.72)',
    marginTop: 8,
    fontSize: 13,
  },
  chartCard: {
    borderRadius: 28,
    overflow: 'hidden',
    padding: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  chartHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  chartTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
  },
  chartSubtitle: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13,
  },
  sparkRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    minHeight: 150,
    gap: 8,
  },
  sparkItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  sparkValue: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  sparkBar: {
    width: 22,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  sparkBarActive: {
    width: 26,
    backgroundColor: '#fff',
  },
  sparkTime: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontWeight: '600',
  },
});

export type UvStyles = typeof styles;
export default styles;
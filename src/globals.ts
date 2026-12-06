import { useSyncExternalStore } from 'react';
import { StyleSheet } from 'react-native';

import Gear, { GearContainer } from '@/src/models/Gear';
import Technician from '@/src/models/Technician';
import Event from '@/src/models/Event';

class MasterDB {
  private listeners = new Set<() => void>();
  gear: GearContainer = {lxFixtures: [], laserFixtures: [], cable: [], infrastructure: [], sfx: [], showControl: []};
  techs: Technician[] = [];
  events: Event[] = [];

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return() => this.listeners.delete(fn);
  }

  private notify = () => this.listeners.forEach(fn => fn())

  getGear = () => this.gear
  getEvents = () => this.events
  getTechs = () => this.techs

  setGear = (gear: GearContainer) => {if (!checkObjEqual(this.gear, gear)) {this.gear = gear; this.notify()}}
  setEvents = (events: Event[]) => {if (!checkObjEqual(this.events, events)) {this.events = events; this.notify()}}
  setTechs = (techs: Technician[]) => {if (!checkObjEqual(this.techs, techs)) {this.techs = techs; this.notify()}}
}
export const MASTER_DB = new MasterDB();

export const useMasterGear = () => useSyncExternalStore(MASTER_DB.subscribe, MASTER_DB.getGear);
export const useMasterEvents = () => useSyncExternalStore(MASTER_DB.subscribe, MASTER_DB.getEvents);
export const useMasterTechs = () => useSyncExternalStore(MASTER_DB.subscribe, MASTER_DB.getTechs);

export enum COLORS {
    BLACK = '#141414',
    GRAY = '#252624',
    WHITE = '#ffffff',
    GOLD = '#b17304',
    WEAK_BROWN = '#6e4702',
    RED = '#721918',
    GREEN = '#447053',
    LIGHT_GRAY = '#808381',
    YELLOW='#e1ad01'
}

export const STD_OPTIONS = {
  locations: ['CO', 'CA'].map(item => ({key: item, val: item})),
  containers: [
    {key: 'INFRASTRUCTURE', val: 'infrastructure'},
    {key: 'LASER FIXTURES', val: 'laserFixtures'},
    {key: 'LX FIXTURES', val: 'lxFixtures'},
    {key: 'SFX', val: 'sfx'},
    {key: 'SHOW CONTROL', val: 'showControl'}
  ]
}

export type KeyVal<T = any> = {key: string, val: T}

export const formatDate = (timestamp: number) => {
  const date = new Date(timestamp);
  return (date.getUTCMonth() + 1) + '-' + date.getUTCDate() + '-' + date.getUTCFullYear().toString().slice(2)
}

export const dateToLocalTrunc = (timestamp: number) => {
  const offset = new Date(timestamp).getTimezoneOffset() * 60 * 1000
  const localDate = new Date(timestamp - offset);
  localDate.setHours(0, 0, 0, 0);
  return localDate.getTime() - offset;
};

export const checkObjEqual = (obj1: object, obj2: object) => JSON.stringify(obj1) === JSON.stringify(obj2)

const globalStyles = StyleSheet.create({
  screenWrapper: {
    paddingTop: 50, 
    backgroundColor: COLORS.BLACK, 
    flex: 1
  },

  modalField: {
    backgroundColor: COLORS.BLACK,
    borderColor: COLORS.GOLD,
    borderWidth: 2,
    borderRadius: 5,
    margin: 10,
    padding: 8,
    justifyContent: 'center'
  },
  
  modalFieldSize: {
    height: 40,
    width: 60
  },

  textInput: {
    color: COLORS.WHITE,
    fontWeight: 'bold',
    alignSelf: 'center'
  },

  border: {
    borderColor: COLORS.GOLD,
    borderWidth: 2,
    borderRadius: 10
  },

  dropdown: {
    margin: 10,
    width: 180
  },

  modalExitButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
    marginTop: 'auto'
  }
});

export default globalStyles;
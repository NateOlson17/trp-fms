import { get, ref } from 'firebase/database';

import Gear, { GearContainer } from '@/src/models/Gear';
import Technician from '@/src/models/Technician';
import Event from '@/src/models/Event';

import { checkObjEqual, MASTER_DB } from '@/src/globals';

import rtdb from '@/src/services/DBConfig';
import { registerDBUpdateHandler } from '@/src/services/DBUpdateHandler';


const getGear = async() => {
  const snapshot = await get(ref(rtdb, 'GearContainer'));
  let newGear: GearContainer = {infrastructure: [], laserFixtures: [], lxFixtures: [], sfx: [], showControl: [], cable: []};

  if (snapshot.exists()) {
    snapshot.forEach(container => { //for each category object in master container (infrastructure, lxFixtures, etc)
      container.forEach(gearItem => { //for each Gear item in category
        newGear[container.key as keyof GearContainer].push(new Gear({...gearItem.val(), key: `${container.key}/${gearItem.key}`})); //get key of current category and push to corresponding Gear array a new Gear object with data from current item
        //structure of gear state is now a GearContainer object consisting of arrays for each category. Each array contains Gear objects
      });
    });
  } else {console.log('GEAR OFFLINE');}

  return newGear;
}

const getEvents = async() => {
  const snapshot = await get(ref(rtdb, 'EventContainer'));
  let newEvents: Event[] = [];

  if (snapshot.exists()) {
    snapshot.forEach(event => {
      newEvents.push(new Event({...event.val(), key: event.key})); //create new event for each item in DB container
    });
  } else {console.log('EVENTS OFFLINE');}

  return newEvents;
}

const getTechs = async() => {
  const snapshot = await get(ref(rtdb, 'TechnicianContainer'));
  let newTechs: Technician[] = [];

  if (snapshot.exists()) {
    snapshot.forEach(tech => {
      const techData = tech.val();
      newTechs.push(new Technician({...techData, archived: techData.archived ?? techData.old ?? false, key: tech.key})); //create new Technician with DB data
    });
  } else {console.log('TECHS OFFLINE');}

  return newTechs;
}


let boundUpdater: ((force?: boolean) => Promise<void>);

export const bindDBUpdater = () => {
  boundUpdater = async(force = false) => {
    const [newGear, newEvents, newTechs] = await Promise.all([getGear(), getEvents(), getTechs()]);

    if (!checkObjEqual(MASTER_DB.gear, newGear) || force) MASTER_DB.setGear(newGear);
    if (!checkObjEqual(MASTER_DB.events, newEvents) || force) MASTER_DB.setEvents(newEvents);
    if (!checkObjEqual(MASTER_DB.techs, newTechs) || force) MASTER_DB.setTechs(newTechs);
  };
};

const updateDB = async(force = false) => await boundUpdater(force);

registerDBUpdateHandler(() => updateDB());

export default updateDB;
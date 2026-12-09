import { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { CalendarList } from 'react-native-calendars';

import Ionicons from '@expo/vector-icons/Ionicons';

import AddEventModal from '@/src/components/CalendarScreenComponents/AddEventModal';
import EventDetail from '@/src/components/CalendarScreenComponents/EventDetail';

import globalStyles, { COLORS, useMasterEvents, useMasterGear, useMasterTechs } from '@/src/globals';

import { STATUS } from '@/src/models/Event';
import type Event from '@/src/models/Event';


const calendarDateKey = (timestamp: number) => {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const calendarDateTimestamp = (dateKey: string) => {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day, 12).getTime();
}

const eventIncludesDate = (event: Event, date: number) => {
  const dateKey = calendarDateKey(date);
  return calendarDateKey(event.startDate) <= dateKey && dateKey <= calendarDateKey(event.endDate);
}

const getShowDayKeys = (events: Event[]) => {
  const showDays = new Set<string>();

  events.forEach(event => {
    const startDate = new Date(event.startDate);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(event.endDate);
    endDate.setHours(0, 0, 0, 0);

    for (const date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
      showDays.add(calendarDateKey(date.getTime()));
    }
  });

  return [...showDays].sort();
}

const getEventDates = (events: Event[]) => {
  const markedDates: Record<string, {startingDay?: boolean, endingDay?: boolean, color: string, textColor?: string}> = {};

  events.forEach(e => {
    const startDate = new Date(e.startDate);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(e.endDate);
    endDate.setHours(0, 0, 0, 0);

    for (const date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
      const dateKey = calendarDateKey(date.getTime());
      markedDates[dateKey] = {
        ...(date.getTime() === startDate.getTime() ? {startingDay: true} : {}),
        ...(date.getTime() === endDate.getTime() ? {endingDay: true} : {}),
        color: e.status.color,
        ...(e.status === STATUS.OUTBOUNDED ? {textColor: COLORS.BLACK} : {})
      };
    }
  });

  return markedDates;
}


const CalendarScreen = () => {
  const gear = useMasterGear();
  const events = useMasterEvents();
  const techs = useMasterTechs();
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [eventDetailVisible, setEventDetailVisible] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date().getTime());
  const eventsForCurrentDate = useMemo(() => events.filter(event => eventIncludesDate(event, currentDate)), [events, currentDate]);
  const showDayKeys = useMemo(() => getShowDayKeys(events), [events]);
  const eventDates = useMemo(() => getEventDates(events), [events]);


  return(
    <View style={globalStyles.screenWrapper}>
      <CalendarList
        horizontal
        scrollEnabled
        pagingEnabled
        pastScrollRange={12}
        futureScrollRange={12}
        theme={{
          calendarBackground: COLORS.BLACK, 
          textSectionTitleColor: COLORS.GOLD,
          dayTextColor: COLORS.WHITE,
          todayTextColor: COLORS.WHITE,
          monthTextColor: COLORS.GOLD
        }}
        renderHeader={date => <Text style={styles.headerText}>{new Date(date).toLocaleString('en-EN', {month: 'long', year: 'numeric'})}</Text>}
        markingType='period'
        markedDates={eventDates}
        onDayPress={day => {
          const selectedDate = calendarDateTimestamp(day.dateString);
          setCurrentDate(selectedDate);
          setEventDetailVisible(events.some(event => eventIncludesDate(event, selectedDate)));
        }}
      />

      {eventDetailVisible && <EventDetail
        currDate={currentDate}
        events={eventsForCurrentDate}
        techs={techs}
        gear={gear}
        onClose={() => setEventDetailVisible(false)}
        canNavigateShowDay={direction => {
          const currentIndex = showDayKeys.indexOf(calendarDateKey(currentDate));
          return Boolean(showDayKeys[currentIndex + direction]);
        }}
        onNavigateShowDay={direction => {
          const currentIndex = showDayKeys.indexOf(calendarDateKey(currentDate));
          const nextShowDay = showDayKeys[currentIndex + direction];
          if (!nextShowDay) return false;
          setCurrentDate(calendarDateTimestamp(nextShowDay));
          return true;
        }}
      />}

      <TouchableOpacity onPress={() => setAddModalVisible(true)} style={styles.addButton}>
        <Ionicons name={'add-circle-outline'} color={COLORS.GOLD} size={100} />
      </TouchableOpacity>

      {addModalVisible && <AddEventModal techs={techs} onClose={() => setAddModalVisible(false)}/>}
    </View>
  )
}

const styles = StyleSheet.create({
  headerText: {
    padding: 5,
    margin: 'auto',
    color: COLORS.GOLD,
    fontWeight: 'bold',
    fontSize: 22
  },

  addButton: {
    alignSelf: 'center', 
    marginTop: 'auto', 
    marginBottom: 20
  }
});

export default CalendarScreen;

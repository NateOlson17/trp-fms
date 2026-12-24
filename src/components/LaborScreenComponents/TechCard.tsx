import React from 'react';
import { Alert, View, TouchableOpacity, StyleSheet, Text} from 'react-native';
import * as Linking from 'expo-linking';

import Ionicons from '@expo/vector-icons/Ionicons';

import Technician from '@/src/models/Technician';


import globalStyles, { COLORS } from '@/src/globals';


const TechCard = React.memo((props: {tech: Technician, onEdit: (tech: Technician) => void}) => {
  const confirmArchive = () => Alert.alert('Archive technician?', `"${props.tech.name}" will be archived and kept in the system.`, [
    {text: 'Cancel', style: 'cancel'},
    {
      text: 'Archive',
      style: 'destructive',
      onPress: async () => {
        try {
          await props.tech.archive();
        } catch (error) {
          Alert.alert('Unable to archive technician', error instanceof Error ? error.message : String(error));
        }
      }
    }
  ]);

  return (
  <View style={styles.card}>
    <View style={{flexDirection: 'row'}}>
      <View style={styles.cardName}>
        <Text style={{color: COLORS.WHITE}}>{props.tech.name}</Text>
      </View>
      <View style={{...styles.cardBubble, alignSelf: 'center'}}>
        <Text style={styles.cardBubbleText}>{props.tech.location}</Text>
      </View>

      <TouchableOpacity style={{marginLeft: 'auto', marginTop: 3}} onPress={() => props.onEdit(props.tech)}>
        <Ionicons name={'create-outline'} color={COLORS.GOLD} size={30}/>
      </TouchableOpacity>
      <TouchableOpacity style={{marginLeft: 5, marginTop: 3, marginRight: 4}} onPress={confirmArchive}>
        <Ionicons name={'trash-outline'} color={COLORS.RED} size={30}/>
      </TouchableOpacity>
    </View>

    <View style={styles.contactContainer}>
      <View style={styles.cardBubble}>
        <Text style={styles.cardBubbleText}>{props.tech.contact}</Text>
      </View>
      {props.tech.contact.includes('@') ?
        <TouchableOpacity  onPress={() => Linking.openURL(`mailto:${props.tech.contact}`)} style={{marginLeft: 5}}>
          <Ionicons name={'mail'} color={COLORS.GOLD} size={20}/>
        </TouchableOpacity>
      :
        <View style={{flexDirection: 'row'}}>
          <TouchableOpacity  onPress={() => Linking.openURL(`tel:${props.tech.contact}`)} style={{marginLeft: 5}}>
            <Ionicons name={'call'} color={COLORS.GOLD} size={20} />
          </TouchableOpacity>
          <TouchableOpacity  onPress={() => Linking.openURL(`sms:${props.tech.contact}`)} style={{marginLeft: 10}}>
            <Ionicons name={'chatbubble'} color={COLORS.GOLD} size={20} />
          </TouchableOpacity>
        </View>
      }
    </View>

    <View style={styles.rolesContainer}>
      {Object.entries(props.tech.roles).every(role => role[1] == 0) &&
        <View style={styles.cardBubble}>
          <Text style={styles.cardBubbleText}>HAND</Text>
        </View>
      }
      {Object.entries(props.tech.roles).filter(role => role[1] != 0).map(role =>
          <View key={role[0]} style={styles.cardBubble}>
            <Text style={styles.cardBubbleText}>{`${(role[0] == 'lsr' ? role[0] : role[0].slice(0, 1)).toUpperCase()}${4 - role[1]}`}</Text>
          </View>
      )}
    </View>

    {props.tech.notes &&
        <View style={styles.cardNotes}>
          <Text style={{color: COLORS.WHITE}}>NOTES</Text>
          <View style={styles.separatorBar}></View>
          <Text style={{color: COLORS.WHITE}}>{props.tech.notes}</Text>
        </View>
      }  
  </View>
  )
})

const styles = StyleSheet.create({
card: {
    ...globalStyles.border,
    borderRadius: 5,
    backgroundColor: COLORS.GRAY,
    margin: 15,
    marginTop: 0,
    minHeight: 120
  },

  cardName: {
    borderTopLeftRadius: 3,
    borderBottomRightRadius: 5,
    backgroundColor: COLORS.GOLD,
    paddingBottom: 6,
    paddingTop: 6,
    paddingLeft: 4,
    paddingRight: 10,
    marginRight: 5
  },

  contactContainer: {
    flexDirection: 'row',
    marginTop: 10,
    marginLeft: 5
  },

  rolesContainer: {
    flexDirection: 'row',
    marginRight: 'auto',
    marginLeft: 5,
    marginTop: 10
  },

  cardBubble: {
    backgroundColor: COLORS.GOLD,
    height: 20,
    borderRadius: 10,
    margin: 4,
    marginTop: 2
  },

  cardBubbleText: {
    margin: 'auto', 
    paddingLeft: 6, 
    paddingRight: 6, 
    color: COLORS.WHITE
  },

  cardNotes: {
    marginTop: 10,
    padding: 5,
    backgroundColor: COLORS.GOLD,
  },

  separatorBar: {
    backgroundColor: COLORS.WHITE,
    height: 2,
    marginBottom: 4
  }
});

export default TechCard;